import { NextResponse } from 'next/server'
import mongoose from 'mongoose'

// Connect to MongoDB
const connectDB = async () => {
  if (mongoose.connections[0].readyState) return
  
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://mouad:mouad@localhost:27017/engagement_bot?authSource=admin')
  } catch (error) {
    console.error('MongoDB connection error:', error)
  }
}

// Get existing models or create them if they don't exist
let SettingsModel: mongoose.Model<any>, UserModel: mongoose.Model<any>

try {
  SettingsModel = mongoose.model('Settings')
} catch (error) {
  const SettingsSchema = new mongoose.Schema({
    users: [{
      discordId: { type: String, required: true, unique: true },
      username: { type: String, required: true },
      twitterHandle: { type: String },
      twitterUserId: { type: String },
      verificationCode: { type: String },
      isVerified: { type: Boolean, default: false },
      points: { type: Number, default: 0 },
      totalEngagements: { type: Number, default: 0 },
      lastEngagement: { type: Date },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now }
    }]
  })
  SettingsModel = mongoose.model('Settings', SettingsSchema)
}

try {
  UserModel = mongoose.model('User')
} catch (error) {
  const UserSchema = new mongoose.Schema({
    discordId: { type: String, required: true, unique: true },
    discordUsername: String,
    verification: String,
    verified_twitter: {
      type: Boolean,
      default: false
    },
    twitterHandle: { type: String, required: true },
    points: { type: Number, default: 0 }
  }, { timestamps: true })
  UserModel = mongoose.model('User', UserSchema)
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB()
    
    const body = await request.json()
    const userId = params.id // This is the discordId
    
    // Try to update in Settings model first
    const settings = await SettingsModel.findOne()
    if (settings) {
      const userIndex = settings.users.findIndex((user: any) => user.discordId === userId)
      if (userIndex !== -1) {
        // Update user in Settings model
        settings.users[userIndex] = {
          ...settings.users[userIndex],
          username: body.username,
          twitterHandle: body.twitterHandle,
          isVerified: body.isVerified,
          points: body.points,
          updatedAt: new Date()
        }
        await settings.save()
        return NextResponse.json({ success: true, source: 'settings' })
      }
    }
    
    // If not found in Settings, try User model
    const user = await UserModel.findOne({ discordId: userId })
    if (user) {
      user.discordUsername = body.username
      user.twitterHandle = body.twitterHandle
      user.verified_twitter = body.isVerified
      user.points = body.points
      await user.save()
      return NextResponse.json({ success: true, source: 'users' })
    }
    
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB()
    
    const userId = params.id // This is the discordId
    
    // Try to delete from Settings model first
    const settings = await SettingsModel.findOne()
    if (settings) {
      const userIndex = settings.users.findIndex((user: any) => user.discordId === userId)
      if (userIndex !== -1) {
        settings.users.splice(userIndex, 1)
        await settings.save()
        return NextResponse.json({ success: true, source: 'settings' })
      }
    }
    
    // If not found in Settings, try User model
    const result = await UserModel.deleteOne({ discordId: userId })
    if (result.deletedCount > 0) {
      return NextResponse.json({ success: true, source: 'users' })
    }
    
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 })
  }
} 