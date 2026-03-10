"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.markNotificationRead = exports.verifyHospital = exports.setUserRole = exports.blockUser = exports.onBloodRequestCreated = exports.respondToBloodRequest = exports.createBloodRequest = void 0;
require("./config/firebase");
const requestController_1 = require("./controllers/requestController");
Object.defineProperty(exports, "createBloodRequest", { enumerable: true, get: function () { return requestController_1.createBloodRequest; } });
Object.defineProperty(exports, "respondToBloodRequest", { enumerable: true, get: function () { return requestController_1.respondToBloodRequest; } });
Object.defineProperty(exports, "onBloodRequestCreated", { enumerable: true, get: function () { return requestController_1.onBloodRequestCreated; } });
const userController_1 = require("./controllers/userController");
Object.defineProperty(exports, "blockUser", { enumerable: true, get: function () { return userController_1.blockUser; } });
Object.defineProperty(exports, "setUserRole", { enumerable: true, get: function () { return userController_1.setUserRole; } });
Object.defineProperty(exports, "verifyHospital", { enumerable: true, get: function () { return userController_1.verifyHospital; } });
const notificationController_1 = require("./controllers/notificationController");
Object.defineProperty(exports, "markNotificationRead", { enumerable: true, get: function () { return notificationController_1.markNotificationRead; } });
//# sourceMappingURL=index.js.map