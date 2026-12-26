"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
var winston_1 = __importDefault(require("winston"));
var Logger = winston_1.default.createLogger({
    transports: [
        new winston_1.default.transports.Console({
            format: winston_1.default.format.combine(winston_1.default.format.uncolorize({ level: true, message: true, raw: true }), winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston_1.default.format.align(), winston_1.default.format.printf(function (info) { return "".concat(info.timestamp, " ").concat(info.level, ": ").concat(info.message); })),
        }),
        new winston_1.default.transports.File({
            filename: 'test-results/logs/execution.log',
            format: winston_1.default.format.combine(winston_1.default.format.uncolorize({ level: true, message: true, raw: true }), winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston_1.default.format.align(), winston_1.default.format.printf(function (info) { return "".concat(info.timestamp, " ").concat(info.level, ": ").concat(info.message); })),
        }),
    ],
});
var TEST_SEPARATOR = "******************************************************************************";
var Log = /** @class */ (function () {
    function Log() {
    }
    Log.testBegin = function (scenario) {
        this.printLogs("Scenario: ".concat(scenario, " - Started"), TEST_SEPARATOR);
    };
    Log.testEnd = function (scenario, status) {
        this.printLogs("Scenario: ".concat(scenario, " - ").concat(status), TEST_SEPARATOR);
    };
    Log.printLogs = function (msg, separator) {
        Logger.info(separator);
        Logger.info("".concat(msg.toUpperCase()));
        Logger.info(separator);
    };
    Log.info = function (message) {
        Logger.info(message);
    };
    Log.error = function (error) {
        Logger.error(error);
    };
    Log.attachText = function (attach, message) {
        Logger.info(message);
        attach(message);
    };
    return Log;
}());
exports.default = Log;
