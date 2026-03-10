"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.onBloodRequestCreated = exports.respondToBloodRequest = exports.createBloodRequest = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const firebase_1 = require("../config/firebase");
const validation_1 = require("../utils/validation");
const donorFinder_1 = require("../services/donorFinder");
const notificationService_1 = require("../services/notificationService");
const types_1 = require("../types");
const region = functions.region('us-central1');
function isHttpsError(err) {
    return (err instanceof Error &&
        'code' in err &&
        typeof err.code === 'string');
}
exports.createBloodRequest = region.https.onCall(async (data, context) => {
    var _a, _b, _c, _d;
    try {
        const uid = (0, validation_1.assertAuthenticated)(context);
        const payload = (0, validation_1.validateBloodRequestInput)(data);
        const userDoc = await firebase_1.db.collection('users').doc(uid).get();
        if (!userDoc.exists) {
            throw new functions.https.HttpsError('failed-precondition', 'User profile not found');
        }
        const userData = userDoc.data();
        if (userData.blocked === true) {
            throw new functions.https.HttpsError('permission-denied', 'User is blocked');
        }
        (0, validation_1.assertHospitalVerified)(uid, userDoc);
        const now = admin.firestore.Timestamp.now();
        const cooldownEnd = new admin.firestore.Timestamp(now.seconds + types_1.COOLDOWN_MINUTES * 60, now.nanoseconds);
        const recentByRequester = await firebase_1.db
            .collection('bloodRequests')
            .where('requesterId', '==', uid)
            .orderBy('createdAt', 'desc')
            .limit(10)
            .get();
        const activeDoc = recentByRequester.docs.find((d) => d.data().status === 'active');
        if (activeDoc) {
            throw new functions.https.HttpsError('failed-precondition', 'You already have an active request');
        }
        if (!recentByRequester.empty) {
            const last = recentByRequester.docs[0].data();
            const cooldownUntil = last.cooldownUntil;
            if (cooldownUntil && cooldownUntil.toMillis() > Date.now()) {
                throw new functions.https.HttpsError('failed-precondition', `Please wait until cooldown ends (${(0, validation_1.getCooldownMinutes)()} minutes between requests)`);
            }
        }
        let lat = (_a = payload.latitude) !== null && _a !== void 0 ? _a : (_b = userData.location) === null || _b === void 0 ? void 0 : _b.latitude;
        let lng = (_c = payload.longitude) !== null && _c !== void 0 ? _c : (_d = userData.location) === null || _d === void 0 ? void 0 : _d.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number') {
            lat = 0;
            lng = 0;
        }
        const location = new admin.firestore.GeoPoint(lat, lng);
        const urgency = payload.urgency === 'Urgent' || payload.urgency === 'Critical'
            ? payload.urgency
            : 'Normal';
        const ref = await firebase_1.db.collection('bloodRequests').add({
            requesterId: uid,
            bloodGroup: payload.bloodGroup,
            units: payload.units,
            hospitalName: payload.hospitalName,
            urgency,
            location,
            status: 'active',
            createdAt: now,
            cooldownUntil: cooldownEnd,
        });
        return { requestId: ref.id };
    }
    catch (err) {
        if (isHttpsError(err))
            throw err;
        console.error('createBloodRequest error:', err);
        throw new functions.https.HttpsError('internal', err instanceof Error ? err.message : 'Failed to create blood request');
    }
});
exports.respondToBloodRequest = region.https.onCall(async (data, context) => {
    var _a;
    try {
        const uid = (0, validation_1.assertAuthenticated)(context);
        const { requestId, accept } = data;
        if (!requestId || typeof accept !== 'boolean') {
            throw new functions.https.HttpsError('invalid-argument', 'Missing requestId or accept');
        }
        const userDoc = await firebase_1.db.collection('users').doc(uid).get();
        if (!userDoc.exists) {
            throw new functions.https.HttpsError('failed-precondition', 'User profile not found');
        }
        if (userDoc.data().blocked === true) {
            throw new functions.https.HttpsError('permission-denied', 'User is blocked');
        }
        const requestRef = firebase_1.db.collection('bloodRequests').doc(requestId);
        const requestSnap = await requestRef.get();
        if (!requestSnap.exists) {
            throw new functions.https.HttpsError('not-found', 'Request not found');
        }
        const reqData = requestSnap.data();
        if (reqData.requesterId === uid) {
            throw new functions.https.HttpsError('invalid-argument', 'Cannot respond to your own request');
        }
        if (reqData.status !== 'active') {
            throw new functions.https.HttpsError('failed-precondition', 'Request is no longer active');
        }
        const responseRef = requestRef.collection('donorResponses').doc(uid);
        await responseRef.set({
            donorId: uid,
            status: accept ? 'accepted' : 'declined',
            respondedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        if (accept) {
            const donorData = userDoc.data();
            const donorName = (_a = donorData.name) !== null && _a !== void 0 ? _a : 'Someone';
            await (0, notificationService_1.notifyRequesterDonorAccepted)(reqData.requesterId, requestId, uid, donorName);
        }
        return { success: true };
    }
    catch (err) {
        if (isHttpsError(err))
            throw err;
        console.error('respondToBloodRequest error:', err);
        throw new functions.https.HttpsError('internal', err instanceof Error ? err.message : 'Failed to respond to request');
    }
});
exports.onBloodRequestCreated = region.firestore
    .document('bloodRequests/{requestId}')
    .onCreate(async (snap, context) => {
    const requestId = context.params.requestId;
    const data = snap.data();
    const requesterId = data.requesterId;
    const bloodGroup = data.bloodGroup;
    const units = data.units;
    const hospitalName = data.hospitalName;
    const urgency = data.urgency;
    const location = data.location;
    if (!location)
        return;
    const lat = location.latitude;
    const lng = location.longitude;
    const donorDocs = await (0, donorFinder_1.findDonorsWithinRadius)(lat, lng, bloodGroup, requesterId);
    const donors = donorDocs.map((doc) => ({
        doc,
        info: (0, donorFinder_1.donorSnapshotToInfo)(doc),
    }));
    await (0, notificationService_1.sendBloodRequestAlerts)(donors, requestId, {
        bloodGroup,
        units,
        hospitalName,
        urgency,
    });
    await firebase_1.db.collection('analytics').add({
        type: 'request_created',
        requestId,
        requesterId,
        donorsNotified: donors.length,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
});
//# sourceMappingURL=requestController.js.map