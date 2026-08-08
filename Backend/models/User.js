import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const UserSettingsSchema = new mongoose.Schema({
    theme: {
        type: String,
        enum: ["system", "light", "dark"],
        default: "system"
    },
    accentColor: {
        type: String,
        enum: ["default", "blue", "purple", "green", "orange", "pink", "red"],
        default: "default"
    },
    contrast: {
        type: String,
        enum: ["default", "high"],
        default: "default"
    },
    iconColor: {
        type: String,
        enum: ["default", "white", "black"],
        default: "default"
    },
    language: {
        type: String,
        default: "auto"
    },
    higherIntelligence: {
        type: Boolean,
        default: false
    },
    dictation: {
        type: Boolean,
        default: true
    },
    enterToSend: {
        type: Boolean,
        default: true
    },
    showTimestamps: {
        type: Boolean,
        default: true
    },
    compactMode: {
        type: Boolean,
        default: false
    },
    autoScroll: {
        type: Boolean,
        default: true
    },
    notifications: {
        email: { type: Boolean, default: true },
        browser: { type: Boolean, default: false },
        completion: { type: Boolean, default: true }
    }
}, { _id: false });

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true
    },
    username: {
        type: String,
        trim: true,
        lowercase: true
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: [true, "Password is required"],
        minlength: 6
    },
    avatar: {
        type: String,
        default: ""
    },
    bio: {
        type: String,
        default: ""
    },
    settings: {
        type: UserSettingsSchema,
        default: () => ({})
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Hash password before saving
UserSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Match password method
UserSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// Transform to JSON (strip password)
UserSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    return obj;
};

export default mongoose.model("User", UserSchema);
