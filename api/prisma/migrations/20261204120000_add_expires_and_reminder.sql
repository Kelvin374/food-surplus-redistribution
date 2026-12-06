
[+] Added Schemas
  - public

[+] Added enums
  - Role
  - OrgType
  - OrgStatus
  - FoodCategory
  - FoodUnit
  - ListingStatus
  - ClaimStatus
  - ReportTarget
  - ReportStatus
  - NotificationType

[+] Added tables
  - User
  - Organization
  - Listing
  - Claim
  - Review
  - Report
  - Notification
  - ImpactRecord
  - RefreshToken

[*] Changed the `Claim` table
  [+] Added unique index on columns (pickupCodeHash)
  [+] Added index on columns (listingId, status)
  [+] Added index on columns (receiverId, status)
  [+] Added index on columns (status, expiresAt)
  [+] Added index on columns (createdAt)
  [+] Added foreign key on columns (listingId)
  [+] Added foreign key on columns (receiverId)

[*] Changed the `ImpactRecord` table
  [+] Added unique index on columns (claimId)
  [+] Added index on columns (donorId, createdAt)
  [+] Added index on columns (receiverId, createdAt)
  [+] Added index on columns (createdAt)
  [+] Added foreign key on columns (claimId)
  [+] Added foreign key on columns (donorId)
  [+] Added foreign key on columns (receiverId)
  [+] Added foreign key on columns (listingId)

[*] Changed the `Listing` table
  [+] Added unique index on columns (recurringInstanceKey)
  [+] Added index on columns (status, expiresAt)
  [+] Added index on columns (status, pickupEnd)
  [+] Added index on columns (donorId, status)
  [+] Added index on columns (category, status)
  [+] Added index on columns (organizationId)
  [+] Added index on columns (nextRecurringAt)
  [+] Added index on columns (createdAt)
  [+] Added foreign key on columns (donorId)
  [+] Added foreign key on columns (organizationId)
  [+] Added foreign key on columns (recurringParentId)

[*] Changed the `Notification` table
  [+] Added index on columns (userId, readAt, createdAt)
  [+] Added index on columns (createdAt)
  [+] Added foreign key on columns (userId)

[*] Changed the `Organization` table
  [+] Added unique index on columns (ownerId)
  [+] Added index on columns (status)
  [+] Added index on columns (type)
  [+] Added foreign key on columns (ownerId)
  [+] Added foreign key on columns (reviewedById)

[*] Changed the `RefreshToken` table
  [+] Added unique index on columns (tokenHash)
  [+] Added index on columns (userId, revokedAt)
  [+] Added index on columns (familyId)
  [+] Added index on columns (expiresAt)
  [+] Added foreign key on columns (userId)

[*] Changed the `Report` table
  [+] Added index on columns (status, createdAt)
  [+] Added index on columns (targetType, targetId)
  [+] Added index on columns (reporterId)
  [+] Added foreign key on columns (reporterId)
  [+] Added foreign key on columns (resolvedById)

[*] Changed the `Review` table
  [+] Added index on columns (revieweeId)
  [+] Added unique index on columns (claimId, reviewerId)
  [+] Added foreign key on columns (claimId)
  [+] Added foreign key on columns (reviewerId)
  [+] Added foreign key on columns (revieweeId)

[*] Changed the `User` table
  [+] Added unique index on columns (email)
  [+] Added index on columns (role)
  [+] Added index on columns (isSuspended)
