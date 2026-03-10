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
exports.markNotificationRead = void 0;
const functions = __importStar(require("firebase-functions"));
const firebase_1 = require("../config/firebase");
const validation_1 = require("../utils/validation");
const region = functions.region('us-central1');
/**
 * Optional: mark a notification as read. Frontend can also update Firestore directly.
 */
exports.markNotificationRead = region.https.onCall(async (data, context) => {
    var _a;
    const uid = (0, validation_1.assertAuthenticated)(context);
    const { notificationId } = data;
    if (!notificationId) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing notificationId');
    }
    const notifRef = firebase_1.db.collection('notifications').doc(notificationId);
    const notifSnap = await notifRef.get();
    if (!notifSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Notification not found');
    }
    if (((_a = notifSnap.data()) === null || _a === void 0 ? void 0 : _a.userId) !== uid) {
        throw new functions.https.HttpsError('permission-denied', 'Not your notification');
    }
    await notifRef.update({ read: true });
    return { success: true };
});
//# sourceMappingURL=notificationController.js.map