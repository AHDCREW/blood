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
exports.verifyHospital = exports.setUserRole = exports.blockUser = void 0;
const functions = __importStar(require("firebase-functions"));
const firebase_1 = require("../config/firebase");
const validation_1 = require("../utils/validation");
const region = functions.region('us-central1');
const VALID_ROLES = ['user', 'hospital', 'admin'];
exports.blockUser = region.https.onCall(async (data, context) => {
    const uid = (0, validation_1.assertAuthenticated)(context);
    const { targetUid, blocked } = data;
    if (!targetUid || typeof blocked !== 'boolean') {
        throw new functions.https.HttpsError('invalid-argument', 'Missing targetUid or blocked');
    }
    const callerDoc = await firebase_1.db.collection('users').doc(uid).get();
    (0, validation_1.assertRole)(uid, callerDoc, ['admin']);
    await firebase_1.db.collection('users').doc(targetUid).update({ blocked });
    return { success: true };
});
exports.setUserRole = region.https.onCall(async (data, context) => {
    const uid = (0, validation_1.assertAuthenticated)(context);
    const { targetUid, role } = data;
    if (!targetUid || !role) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing targetUid or role');
    }
    if (!VALID_ROLES.includes(role)) {
        throw new functions.https.HttpsError('invalid-argument', 'role must be one of: user, hospital, admin');
    }
    const callerDoc = await firebase_1.db.collection('users').doc(uid).get();
    (0, validation_1.assertRole)(uid, callerDoc, ['admin']);
    await firebase_1.db.collection('users').doc(targetUid).update({ role });
    return { success: true };
});
exports.verifyHospital = region.https.onCall(async (data, context) => {
    const uid = (0, validation_1.assertAuthenticated)(context);
    const { targetUid } = data;
    if (!targetUid) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing targetUid');
    }
    const callerDoc = await firebase_1.db.collection('users').doc(uid).get();
    (0, validation_1.assertRole)(uid, callerDoc, ['admin']);
    await firebase_1.db.collection('users').doc(targetUid).update({ verified: true });
    return { success: true };
});
//# sourceMappingURL=userController.js.map