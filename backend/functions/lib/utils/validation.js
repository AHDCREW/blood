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
exports.validateBloodRequestInput = validateBloodRequestInput;
exports.assertAuthenticated = assertAuthenticated;
exports.assertRole = assertRole;
exports.assertHospitalVerified = assertHospitalVerified;
exports.getCooldownMinutes = getCooldownMinutes;
const functions = __importStar(require("firebase-functions"));
const types_1 = require("../types");
function validateBloodRequestInput(data) {
    if (!data || typeof data !== 'object') {
        throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid payload');
    }
    const d = data;
    const bloodGroup = d.bloodGroup;
    const hospitalName = d.hospitalName;
    const units = d.units;
    if (typeof bloodGroup !== 'string' || !bloodGroup.trim()) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid bloodGroup');
    }
    if (typeof hospitalName !== 'string' || !hospitalName.trim()) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid hospitalName');
    }
    if (typeof units !== 'number' || !Number.isFinite(units)) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid units');
    }
    const latitude = d.latitude != null ? Number(d.latitude) : undefined;
    const longitude = d.longitude != null ? Number(d.longitude) : undefined;
    return {
        bloodGroup: String(bloodGroup).trim(),
        hospitalName: String(hospitalName).trim(),
        units: Math.max(1, Math.min(50, Math.floor(units))),
        urgency: typeof d.urgency === 'string' ? d.urgency : undefined,
        latitude: Number.isFinite(latitude) ? latitude : undefined,
        longitude: Number.isFinite(longitude) ? longitude : undefined,
    };
}
function assertAuthenticated(context) {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Must be signed in');
    }
    return context.auth.uid;
}
function assertRole(uid, userDoc, allowedRoles) {
    var _a;
    if (!(userDoc === null || userDoc === void 0 ? void 0 : userDoc.exists)) {
        throw new functions.https.HttpsError('failed-precondition', 'User profile not found');
    }
    const role = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role;
    if (!role || !allowedRoles.includes(role)) {
        throw new functions.https.HttpsError('permission-denied', 'Insufficient permissions');
    }
}
function assertHospitalVerified(_uid, userDoc) {
    if (!(userDoc === null || userDoc === void 0 ? void 0 : userDoc.exists))
        return;
    const data = userDoc.data();
    const role = data === null || data === void 0 ? void 0 : data.role;
    if (role === 'hospital') {
        if ((data === null || data === void 0 ? void 0 : data.verified) !== true) {
            throw new functions.https.HttpsError('failed-precondition', 'Hospital accounts must be verified to create requests');
        }
    }
}
function getCooldownMinutes() {
    return types_1.COOLDOWN_MINUTES;
}
//# sourceMappingURL=validation.js.map