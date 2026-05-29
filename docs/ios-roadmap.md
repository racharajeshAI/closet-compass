# iOS roadmap (not yet implemented)

A SwiftUI client on the **same backend** built in Stage 2. No business logic is
re-implemented in Swift — the deterministic engine stays server-side behind `/recommend/*`.

## Screens
Onboarding · Permission explanation (location + photos) · Home (today's weather + outfit)
· Wardrobe (grid) · Add garment (camera/photo) · Garment detail/edit · Trip planner ·
Saved outfits · Settings/privacy · Account / cloud sync.

## Architecture
- SwiftUI + a small `APIClient` (URLSession, async/await) targeting the shared backend.
- Local cache via SwiftData/CoreData; offline read of the last sync + cached forecast.
- Recommendation and AI run on the backend; the app sends weather + preferences and
  renders the response.

## Auth
**Sign in with Apple** → Supabase Auth. Session + refresh tokens stored in the **Keychain**,
never in `UserDefaults`. App Transport Security on (HTTPS only).

## Location
CoreLocation with *coarse* permission where possible; send rounded coordinates or a chosen
city to `/api/weather`. Clear `NSLocationWhenInUseUsageDescription` copy.

## Photos / upload
PhotosPicker or camera → request a signed upload URL → PUT to private Storage →
`/api/ai/analyze-garment`. Clear `NSPhotoLibraryUsageDescription` /
`NSCameraUsageDescription` copy. Strip EXIF before upload.

## TestFlight & release
Fastlane lane for `xcodebuild` + tests + SwiftLint; upload to TestFlight for internal then
external testing. App Store: privacy **nutrition labels** (data linked to user: wardrobe
photos, email; not used for tracking), account deletion + data export, screenshots, review.

## Privacy labels (planned)
Photos (app functionality, linked to user, not for tracking), coarse location (app
functionality, not linked, not for tracking), email (account, linked). No third-party SDK
tracking.
