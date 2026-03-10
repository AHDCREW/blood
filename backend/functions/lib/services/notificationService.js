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
exports.sendPushToDonor = sendPushToDonor;
exports.sendBloodRequestAlerts = sendBloodRequestAlerts;
exports.notifyRequesterDonorAccepted = notifyRequesterDonorAccepted;
const admin = __importStar(require("firebase-admin"));
const firebase_1 = require("../config/firebase");
const emailService_1 = require("./emailService");
const types_1 = require("../types");
const SMS_LIMIT_PER_REQUEST = 10;
async function sendPushToDonor(donorId, fcmToken, title, body, data) {
    try {
        await admin.messaging().send({
            token: fcmToken,
            notification: { title, body },
            data,
        });
    }
    catch (e) {
        console.warn('FCM to', donorId, e);
    }
}
async function sendBloodRequestAlerts(donors, requestId, payload) {
    const appUrl = process.env.APP_URL || 'https://yourapp.com';
    const message = `Emergency: ${payload.bloodGroup} blood needed within ${types_1.RADIUS_KM}km. ${payload.units} unit(s). ${payload.hospitalName}. Urgency: ${payload.urgency}. Tap to respond.`;
    let smsSent = 0;
    const sendSmsForCritical = payload.urgency === 'Critical';
    for (const { doc: donorDoc, info } of donors) {
        const donorId = donorDoc.id;
        await firebase_1.db.collection('notifications').add({
            userId: donorId,
            requestId,
            type: 'blood_request_alert',
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            payload: Object.assign({ message }, payload),
        });
        if (info.fcmToken) {
            await sendPushToDonor(donorId, info.fcmToken, 'Blood needed nearby', message, { requestId, screen: 'alert' });
        }
        if (info.email) {
            try {
                await (0, emailService_1.sendBloodRequestEmail)(info.email, message, requestId, appUrl);
            }
            catch (e) {
                console.warn('Email to', donorId, e);
            }
        }
        if (sendSmsForCritical || info.smsEnabled) {
            if (smsSent < SMS_LIMIT_PER_REQUEST) {
                smsSent++;
                // Optional: integrate Twilio to send SMS to info.phone
            }
        }
    }
}
// Used when a donor accepts: notify the requester
async function notifyRequesterDonorAccepted(requesterId, requestId, donorId, donorName) {
    var _a;
    const message = `A donor (${donorName || 'Someone'}) accepted your blood request.`;
    await firebase_1.db.collection('notifications').add({
        userId: requesterId,
        requestId,
        type: 'donor_accepted',
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        payload: { message, donorId },
    });
    const requesterSnap = await firebase_1.db.collection('users').doc(requesterId).get();
    const fcmToken = (_a = requesterSnap.data()) === null || _a === void 0 ? void 0 : _a.fcmToken;
    if (fcmToken) {
        await sendPushToDonor(requesterId, fcmToken, 'Donor accepted', 'A donor accepted your blood request. Check the app for contact details.', { requestId, screen: 'alert' });
    }
}
//# sourceMappingURL=notificationService.js.map