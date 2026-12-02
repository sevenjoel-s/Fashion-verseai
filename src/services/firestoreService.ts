import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  increment,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import type {
  AiJobDoc,
  BrandKitDoc,
  ColorPaletteDoc,
  CommunityPostDoc,
  ContentReportDoc,
  CreditTransactionDoc,
  FashionCollection,
  FashionDesign,
  LookbookDoc,
  MarketplaceItemDoc,
  MarketplacePurchaseDoc,
  NotificationDoc,
  PlatformConfigDoc,
  ProductionPlanDoc,
  SewingPattern,
  SupportTicketDoc,
  TeamDoc,
  TeamMemberDoc,
  TextileDesign,
  TryOnSessionDoc,
  UserPrivateInfo,
  UserPublicProfile,
  VirtualModelDoc,
} from '../types/fashion';

export function newId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 14);
  return `${prefix}_${rand}`;
}

export async function syncUserAccount(user: User): Promise<{
  publicProfile: UserPublicProfile;
  privateInfo: UserPrivateInfo;
}> {
  const pubRef = doc(db, 'users', user.uid);
  const privRef = doc(db, 'users', user.uid, 'private', 'info');

  let publicProfile: UserPublicProfile | null = null;
  let privateInfo: UserPrivateInfo | null = null;

  try {
    const [pubSnap, privSnap] = await Promise.all([getDoc(pubRef), getDoc(privRef)]);
    if (pubSnap.exists()) {
      publicProfile = pubSnap.data() as UserPublicProfile;
    } else {
      const payload: UserPublicProfile = {
        uid: user.uid,
        displayName: (user.displayName || user.email?.split('@')[0] || 'Designer').slice(0, 80),
        studioName: 'Atelier Studio',
        bio: 'Independent fashion creator on Fashion Verse AI.',
        avatarUrl: user.photoURL || '',
        role: 'creator',
        planTier: 'free',
        isVerified: Boolean(user.emailVerified),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(pubRef, payload);
      publicProfile = payload;
    }

    if (privSnap.exists()) {
      privateInfo = privSnap.data() as UserPrivateInfo;
    } else {
      const privPayload: UserPrivateInfo = {
        uid: user.uid,
        email: user.email || 'user@fashionverse.ai',
        creditsBalance: 25,
        creditsMonthlyAllowance: 25,
        subscriptionStatus: 'free',
        billingCycle: 'monthly',
        measurementUnit: 'cm',
        currency: 'USD',
        language: 'en',
        photoConsentAccepted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(privRef, privPayload);
      privateInfo = privPayload;

      // Record initial signup credit allocation
      const txId = newId('tx');
      await setDoc(doc(db, 'creditTransactions', txId), {
        ownerId: user.uid,
        type: 'allocation',
        amount: 25,
        balanceAfter: 25,
        description: 'Welcome Free plan AI credit allocation',
        createdAt: serverTimestamp(),
      });
    }
    return { publicProfile, privateInfo };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function recordAiJobAndDebit(opts: {
  uid: string;
  tool: string;
  model: string;
  provider: string;
  status: 'completed' | 'failed';
  prompt: string;
  creditCost: number;
  latencyMs?: number;
  errorMessage?: string;
  currentBalance: number;
}): Promise<number> {
  const jobId = newId('job');
  const nextBalance =
    opts.status === 'completed' ? Math.max(0, opts.currentBalance - opts.creditCost) : opts.currentBalance;

  try {
    const batch = writeBatch(db);
    const jobRef = doc(db, 'aiJobs', jobId);
    const jobData: Record<string, unknown> = {
      ownerId: opts.uid,
      tool: opts.tool.slice(0, 80),
      model: opts.model.slice(0, 80),
      provider: opts.provider.slice(0, 60),
      status: opts.status,
      prompt: opts.prompt.slice(0, 2000),
      creditCost: opts.status === 'completed' ? opts.creditCost : 0,
      latencyMs: opts.latencyMs ?? 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (opts.errorMessage) jobData.errorMessage = opts.errorMessage.slice(0, 500);
    batch.set(jobRef, jobData);

    if (opts.status === 'completed' && opts.creditCost > 0) {
      batch.update(doc(db, 'users', opts.uid, 'private', 'info'), {
        creditsBalance: nextBalance,
        updatedAt: serverTimestamp(),
      });
      const txRef = doc(db, 'creditTransactions', newId('tx'));
      batch.set(txRef, {
        ownerId: opts.uid,
        type: 'debit',
        amount: -opts.creditCost,
        balanceAfter: nextBalance,
        description: `${opts.tool} AI generation`,
        jobId,
        createdAt: serverTimestamp(),
      });
    }

    const notifRef = doc(db, 'notifications', newId('ntf'));
    batch.set(notifRef, {
      ownerId: opts.uid,
      type: opts.status === 'completed' ? 'ai_complete' : 'ai_failed',
      title: opts.status === 'completed' ? `${opts.tool} ready` : `${opts.tool} failed`,
      body:
        opts.status === 'completed'
          ? `Generated with ${opts.model} (${opts.creditCost} credits used).`
          : opts.errorMessage || 'Generation could not complete.',
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return nextBalance;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `aiJobs/${jobId}`);
  }
}

export async function listOwnedDocs<T>(colName: string, uid: string, maxRows = 50): Promise<T[]> {
  try {
    const q = query(collection(db, colName), where('ownerId', '==', uid), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

export async function listPublicCollections(maxRows = 12): Promise<FashionCollection[]> {
  try {
    const q = query(collection(db, 'collections'), where('visibility', '==', 'public'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FashionCollection);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'collections');
  }
}

export async function listPublicDesigns(maxRows = 12): Promise<FashionDesign[]> {
  try {
    const q = query(collection(db, 'designs'), where('visibility', '==', 'public'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FashionDesign);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'designs');
  }
}

export async function saveOwnedDoc<T extends Record<string, unknown>>(
  colName: string,
  id: string,
  data: T,
  isCreate = true
): Promise<void> {
  try {
    const ref = doc(db, colName, id);
    if (isCreate) {
      await setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } else {
      await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function deleteOwnedDoc(colName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function updateUserPreferences(
  uid: string,
  prefs: Partial<Pick<UserPrivateInfo, 'measurementUnit' | 'currency' | 'language' | 'photoConsentAccepted'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      ...prefs,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/private/info`);
  }
}

export async function updatePublicProfile(
  uid: string,
  updates: Partial<Pick<UserPublicProfile, 'displayName' | 'studioName' | 'bio'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

// Marketplace
export async function listMarketplaceItems(maxRows = 30): Promise<MarketplaceItemDoc[]> {
  try {
    const q = query(collection(db, 'marketplaceItems'), where('status', '==', 'active'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MarketplaceItemDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'marketplaceItems');
  }
}

export async function listMyPurchases(uid: string): Promise<MarketplacePurchaseDoc[]> {
  try {
    const q = query(collection(db, 'marketplacePurchases'), where('buyerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MarketplacePurchaseDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'marketplacePurchases');
  }
}

export async function claimFreeMarketplaceItem(uid: string, item: MarketplaceItemDoc): Promise<void> {
  const purchaseId = newId('pur');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'marketplacePurchases', purchaseId), {
      buyerId: uid,
      itemId: item.id,
      sellerId: item.sellerId,
      title: item.title.slice(0, 140),
      priceCents: 0,
      status: 'free_claim',
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'marketplaceItems', item.id), {
      downloadCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `marketplacePurchases/${purchaseId}`);
  }
}

// Community
export async function listCommunityPosts(maxRows = 30): Promise<CommunityPostDoc[]> {
  try {
    const q = query(collection(db, 'communityPosts'), where('visibility', '==', 'public'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as CommunityPostDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'communityPosts');
  }
}

export async function togglePostLike(postId: string, uid: string): Promise<boolean> {
  const likeRef = doc(db, 'communityPosts', postId, 'likes', uid);
  const postRef = doc(db, 'communityPosts', postId);
  try {
    const likeSnap = await getDoc(likeRef);
    const batch = writeBatch(db);
    if (likeSnap.exists()) {
      batch.delete(likeRef);
      batch.update(postRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
      await batch.commit();
      return false;
    } else {
      batch.set(likeRef, { uid, postId, createdAt: serverTimestamp() });
      batch.update(postRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
      await batch.commit();
      return true;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `communityPosts/${postId}/likes/${uid}`);
  }
}

export async function listPostComments(postId: string) {
  try {
    const q = query(collection(db, 'communityPosts', postId, 'comments'), orderBy('createdAt', 'desc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as {
      id: string;
      authorId: string;
      authorName: string;
      body: string;
    }[];
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `communityPosts/${postId}/comments`);
  }
}

export async function addPostComment(postId: string, uid: string, authorName: string, body: string): Promise<void> {
  const commentId = newId('cmt');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'communityPosts', postId, 'comments', commentId), {
      authorId: uid,
      authorName: authorName.slice(0, 100),
      postId,
      body: body.slice(0, 600),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'communityPosts', postId), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `communityPosts/${postId}/comments/${commentId}`);
  }
}

// Teams
export async function createTeamWithOwner(uid: string, displayName: string, name: string, description: string): Promise<string> {
  const teamId = newId('tm');
  try {
    await setDoc(doc(db, 'teams', teamId), {
      ownerId: uid,
      name: name.slice(0, 120),
      description: description.slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'teams', teamId, 'members', uid), {
      uid,
      teamId,
      displayName: displayName.slice(0, 100),
      role: 'owner',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'auditLogs', newId('aud')), {
      actorId: uid,
      action: 'team.create',
      targetType: 'team',
      targetId: teamId,
      details: `Created team ${name.slice(0, 80)}`,
      createdAt: serverTimestamp(),
    });
    return teamId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `teams/${teamId}`);
  }
}

export async function addTeamMember(
  actorUid: string,
  teamId: string,
  memberUid: string,
  displayName: string,
  role: TeamMemberDoc['role']
): Promise<void> {
  try {
    await setDoc(doc(db, 'teams', teamId, 'members', memberUid), {
      uid: memberUid,
      teamId,
      displayName: displayName.slice(0, 100),
      role,
      status: 'invited',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'auditLogs', newId('aud')), {
      actorId: actorUid,
      action: 'team.member_invite',
      targetType: 'team',
      targetId: teamId,
      details: `Invited ${displayName.slice(0, 60)} as ${role}`,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `teams/${teamId}/members/${memberUid}`);
  }
}

// Admin queries
export async function adminFetchOverview() {
  try {
    const [usersSnap, jobsSnap, ticketsSnap, reportsSnap, configSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(50))),
      getDocs(query(collection(db, 'aiJobs'), limit(50))),
      getDocs(query(collection(db, 'supportTickets'), limit(50))),
      getDocs(query(collection(db, 'reports'), limit(50))),
      getDoc(doc(db, 'platformConfig', 'public')),
    ]);
    return {
      users: usersSnap.docs.map((d) => d.data() as UserPublicProfile),
      jobs: jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as AiJobDoc),
      tickets: ticketsSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as SupportTicketDoc),
      reports: reportsSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as ContentReportDoc),
      config: configSnap.exists() ? (configSnap.data() as PlatformConfigDoc) : null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin_overview');
  }
}

export async function adminSavePlatformConfig(uid: string, config: Omit<PlatformConfigDoc, 'updatedBy' | 'updatedAt'>) {
  try {
    await setDoc(doc(db, 'platformConfig', 'public'), {
      ...config,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'platformConfig/public');
  }
}

export type {
  AiJobDoc,
  BrandKitDoc,
  ColorPaletteDoc,
  CreditTransactionDoc,
  LookbookDoc,
  NotificationDoc,
  ProductionPlanDoc,
  SewingPattern,
  SupportTicketDoc,
  TeamDoc,
  TextileDesign,
  TryOnSessionDoc,
  VirtualModelDoc,
};
