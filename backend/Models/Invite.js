import mongoose from 'mongoose';

// Schéma Invité
const inviteSchema = new mongoose.Schema({
    
    inviteId: { 
        type: String, 
        required: true, 
        unique: true,
        default: () => Math.floor(100000 + Math.random() * 900000).toString()
    },
    image: { type: String },
    nom: { type: String, required: true },
    prenom: { type: String, required: true },
    telephone: { type: String, required: false, default: '' },
    email: { type: String, required: false, default: '' },
    nomTable: { type: String },
    titre: {
    type: String,
    enum: ['M', 'Mme', 'Mlle', 'couple'],
    default: '' 
    },
    status: { 
        type: String, 
        required: true,
        enum: ['P', 'A'],
        default: 'A'
    },
    billetEnvoye: {
        type: Boolean,
        default: false
    },
    presenceAt: { type: Date, default: null },
    presenceByName: { type: String, default: null },
    presenceByRole: { type: String, default: null },
    exitAt: { type: Date, default: null },
    exitByName: { type: String, default: null },
    exitByRole: { type: String, default: null },
    createdAt: { type: Date, default: null },
    createdByName: { type: String, default: null },
    createdByRole: { type: String, default: null },
    updatedAt: { type: Date, default: null },
    updatedByName: { type: String, default: null },
    updatedByRole: { type: String, default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
});


const Invite = mongoose.model('Invite', inviteSchema);

export default  Invite 