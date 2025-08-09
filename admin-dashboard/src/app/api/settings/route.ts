import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { SettingsModel } from '@/lib/models'

// Connect to MongoDB
const connectDB = async () => {
  if (mongoose.connections[0].readyState) return
  
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://mouad:mouad@mongo:27017/engagement_bot?authSource=admin')
  } catch (error) {
    console.error('MongoDB connection error:', error)
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get authentication headers
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    if (!authHeader && !token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    await connectDB()
    
    // Get settings from database using shared model
    const settings = await SettingsModel.findOne()
    
    if (!settings) {
      return NextResponse.json({
        rateLimits: {
          verify: {
            window: 1800,
            maxAttempts: 2,
            waitTimes: {
              firstAttempt: 0,
              secondAttempt: 300,
              thirdAttempt: 3600
            }
          },
          engagement: {
            window: 3600,
            maxAttempts: 1
          }
        },
        engagement: {
          pointsPerEngagement: 15,
          engagementTypes: {
            likes: true,
            comments: true,
            retweets: true
          },
          verificationRequired: true,
          individualSettings: {
            likes: {
              enabled: true,
              pointsPerEngagement: 15,
              verificationRequired: true,
              cooldownMinutes: 60
            },
            comments: {
              enabled: true,
              pointsPerEngagement: 20,
              verificationRequired: true,
              cooldownMinutes: 120,
              minLength: 10
            },
            retweets: {
              enabled: true,
              pointsPerEngagement: 25,
              verificationRequired: true,
              cooldownMinutes: 180
            }
          }
        },
        cache: {
          enabled: true,
          ttl: {
            likes: 300,
            retweets: 600,
            comments: 900
          },
          maxSize: 1000
        },
        discord: {
          engagementChannelId: '',
          responseChannelId: '',
          adminRoleId: '',
          embedColor: '#0099ff',
          embedFooter: 'Engagement Bot'
        },
        twitter: {
          rapidApiKey: '',
          rapidApiHost: 'twitter154.p.rapidapi.com',
          maxRetries: 3,
          timeout: 10000
        }
      })
    }

    // Convert MongoDB document to plain object and handle ObjectId serialization
    if (settings.botConfig) {
      const botConfig = JSON.parse(JSON.stringify(settings.botConfig))
      return NextResponse.json(botConfig)
    } else {
      // Return default settings if botConfig is not found
      return NextResponse.json({
        rateLimits: {
          verify: {
            window: 1800,
            maxAttempts: 2,
            waitTimes: {
              firstAttempt: 0,
              secondAttempt: 300,
              thirdAttempt: 3600
            }
          },
          engagement: {
            window: 3600,
            maxAttempts: 1
          }
        },
        engagement: {
          pointsPerEngagement: 15,
          engagementTypes: {
            likes: true,
            comments: true,
            retweets: true
          },
          verificationRequired: true,
          individualSettings: {
            likes: {
              enabled: true,
              pointsPerEngagement: 15,
              verificationRequired: true,
              cooldownMinutes: 60
            },
            comments: {
              enabled: true,
              pointsPerEngagement: 20,
              verificationRequired: true,
              cooldownMinutes: 120,
              minLength: 10
            },
            retweets: {
              enabled: true,
              pointsPerEngagement: 25,
              verificationRequired: true,
              cooldownMinutes: 180
            }
          }
        },
        cache: {
          enabled: true,
          ttl: {
            likes: 300,
            retweets: 600,
            comments: 900
          },
          maxSize: 1000
        },
        discord: {
          engagementChannelId: '',
          responseChannelId: '',
          adminRoleId: '',
          embedColor: '#0099ff',
          embedFooter: 'Engagement Bot'
        },
        twitter: {
          rapidApiKey: '',
          rapidApiHost: 'twitter154.p.rapidapi.com',
          maxRetries: 3,
          timeout: 10000
        }
      })
    }
  } catch (error) {
    console.error('Error fetching settings:', error)
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Get authentication headers
    const authHeader = request.headers.get('authorization')
    const token = request.cookies.get('token')?.value

    if (!authHeader && !token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    await connectDB()
    
    const body = await request.json()
    
    // Update settings in database using shared model
    let settings = await SettingsModel.findOne()
    
    if (!settings) {
      settings = new SettingsModel()
    }
    
    settings.botConfig = body
    settings.metadata = {
      ...settings.metadata,
      updatedAt: new Date()
    }
    
    await settings.save()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating settings:', error)
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
} 