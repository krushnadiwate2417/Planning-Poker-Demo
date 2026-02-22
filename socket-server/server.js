"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
const HTTPserver = (0, http_1.createServer)(app);
const io = new socket_io_1.Server(HTTPserver, {
    cors: {
        origin: "*"
    }
});
const sessions = {};
io.on("connection", (socket) => {
    console.log("Connected", socket.id);
});
HTTPserver.listen(3000, () => {
    console.log("Server running on 3000");
});
