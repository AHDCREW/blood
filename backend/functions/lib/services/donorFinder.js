"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findDonorsWithinRadius = findDonorsWithinRadius;
exports.donorSnapshotToInfo = donorSnapshotToInfo;
const firebase_1 = require("../config/firebase");
const distanceCalculator_1 = require("../utils/distanceCalculator");
async function findDonorsWithinRadius(requestLat, requestLon, bloodGroup, excludeUid) {
    const usersSnap = await firebase_1.db
        .collection('users')
        .where('isDonor', '==', true)
        .where('isAvailable', '==', true)
        .where('bloodGroup', '==', bloodGroup)
        .get();
    const inRadius = [];
    for (const doc of usersSnap.docs) {
        if (doc.id === excludeUid)
            continue;
        const d = doc.data();
        const loc = d.location;
        if (!loc || typeof loc.latitude !== 'number' || typeof loc.longitude !== 'number')
            continue;
        const dist = (0, distanceCalculator_1.haversineDistanceKm)(requestLat, requestLon, loc.latitude, loc.longitude);
        if (dist <= distanceCalculator_1.RADIUS_KM)
            inRadius.push(doc);
    }
    return inRadius;
}
function donorSnapshotToInfo(doc) {
    const d = doc.data();
    return {
        id: doc.id,
        fcmToken: d.fcmToken,
        email: d.email,
        phone: d.phone,
        smsEnabled: d.smsEnabled,
    };
}
//# sourceMappingURL=donorFinder.js.map