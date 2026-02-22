import { prisma } from './prisma'

/**
 * Check if a user's profile is complete enough to use the platform
 * Returns completion status and missing fields
 */
export async function checkProfileCompletion(userId: string): Promise<{
  isComplete: boolean
  missingFields: string[]
  completionPercentage: number
}> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (!user) {
    return {
      isComplete: false,
      missingFields: ['User not found'],
      completionPercentage: 0,
    }
  }

  const requiredFields: string[] = []

  // Common required fields for all users
  if (!user.name || user.name.trim().length === 0) {
    requiredFields.push('name')
  }

  // Role-specific requirements
  if (user.role === 'OWNER') {
    // Owners need bio for their listings
    if (!user.bio || user.bio.trim().length < 20) {
      requiredFields.push('bio')
    }
  } else if (user.role === 'RENTER') {
    // Renters need at least name and email (already checked)
    // No additional required fields for basic onboarding
  }

  // Calculate completion percentage
  const totalFields = user.role === 'OWNER' ? 2 : 1 // name + role-specific fields
  const completedFields = totalFields - requiredFields.length
  const completionPercentage = Math.round((completedFields / totalFields) * 100)

  return {
    isComplete: requiredFields.length === 0,
    missingFields: requiredFields,
    completionPercentage,
  }
}

/**
 * Get profile completion status for API responses
 */
export async function getProfileCompletionStatus(userId: string) {
  return await checkProfileCompletion(userId)
}
