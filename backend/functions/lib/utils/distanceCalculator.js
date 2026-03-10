"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RADIUS_KM = void 0;
exports.haversineDistanceKm = haversineDistanceKm;
const types_1 = require("../types");
Object.defineProperty(exports, "RADIUS_KM", { enumerable: true, get: function () { return types_1.RADIUS_KM; } });
const EARTH_RADIUS_KM = 6371;
function haversineDistanceKm(lat1, lon1, lat2, lon2) {
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS_KM * c;
}
//# sourceMappingURL=distanceCalculator.js.map