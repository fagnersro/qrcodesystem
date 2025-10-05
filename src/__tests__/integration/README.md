# Integration Tests

This directory contains comprehensive integration tests for the QR Store Scanner feature. These tests verify complete user workflows and system behavior across different scenarios.

## Test Categories

### 1. QR Scanning Flow (`qr-scanning-flow.test.tsx`)
- **Purpose**: Tests the complete QR scanning workflow from camera access to store navigation
- **Coverage**:
  - Successful QR code scanning and navigation
  - Manual store ID input fallback
  - Camera permission handling
  - Invalid QR code error handling
  - Responsive behavior across devices

### 2. Store Navigation (`store-navigation.test.tsx`)
- **Purpose**: Tests navigation between store sections and data loading
- **Coverage**:
  - Store page data loading and display
  - Section navigation (equipment, maintenance, schedules)
  - Error handling for missing stores
  - Data filtering and search functionality
  - Real-time data updates

### 3. Image Upload Flow (`image-upload-flow.test.tsx`)
- **Purpose**: Tests complete image handling from upload to gallery display
- **Coverage**:
  - Single and multiple file uploads
  - Image compression and optimization
  - Gallery visualization and navigation
  - Modal image viewing with zoom
  - Upload error handling and retry
  - Responsive image layouts

### 4. Responsive Behavior (`responsive-behavior.test.tsx`)
- **Purpose**: Tests layout adaptation across different screen sizes
- **Coverage**:
  - Mobile viewport adaptations (375px)
  - Tablet viewport layouts (768px)
  - Desktop layouts (1024px+)
  - Orientation change handling
  - Touch vs mouse interactions
  - Accessibility across screen sizes

### 5. Error Handling Scenarios (`error-handling-scenarios.test.tsx`)
- **Purpose**: Tests comprehensive error recovery and user feedback
- **Coverage**:
  - Network connectivity issues
  - Authentication and authorization errors
  - Data validation errors
  - Component error boundaries
  - Recovery mechanisms and retry logic
  - User-friendly error messages

### 6. Full Integration (`full-integration.test.tsx`)
- **Purpose**: Tests complete end-to-end user workflows
- **Coverage**:
  - Complete QR scan to store view workflow
  - Multi-device responsive workflows
  - Error recovery workflows
  - Performance with large datasets
  - Accessibility compliance

## Test Utilities

### Setup (`setup.tsx`)
Provides common mocks and utilities:
- Next.js component mocks (Image, Link)
- Browser API mocks (IntersectionObserver, ResizeObserver, matchMedia)
- Storage mocks (localStorage, sessionStorage)
- Test data factories
- Viewport simulation utilities
- Network simulation utilities
- Camera simulation utilities

### Mock Data Factories
- `createMockStore()` - Creates test store data
- `createMockEquipment()` - Creates test equipment data
- `createMockMaintenance()` - Creates test maintenance data
- `createMockSchedule()` - Creates test schedule data
- `createMockPhoto()` - Creates test photo data

### Viewport Utilities
- `setMobileViewport()` - Simulates mobile screen size
- `setTabletViewport()` - Simulates tablet screen size
- `setDesktopViewport()` - Simulates desktop screen size

### Network Utilities
- `simulateNetworkError()` - Simulates network failures
- `simulateSlowNetwork()` - Simulates slow connections

### Camera Utilities
- `mockCameraSuccess()` - Mocks successful camera access
- `mockCameraFailure()` - Mocks camera access failures

## Running Tests

### All Integration Tests
```bash
npm run test:integration
```

### Watch Mode
```bash
npm run test:integration:watch
```

### Specific Test File
```bash
npm test -- --testPathPatterns=qr-scanning-flow
```

### All Tests (Unit + Integration)
```bash
npm run test:all
```

## Test Requirements Coverage

These integration tests verify the following requirements from the specification:

### Requirement 1.1 - QR Code Scanning
- ✅ QR code scanning with camera access
- ✅ Navigation to store page on successful scan
- ✅ Error handling for invalid QR codes

### Requirement 1.2 - Store Data Display
- ✅ Store information loading and display
- ✅ Equipment list with details
- ✅ Maintenance history with photos
- ✅ Schedule information

### Requirement 4.3 - Photo Upload
- ✅ Image upload functionality
- ✅ Multiple file handling
- ✅ Upload progress and error states

### Requirement 4.4 - Photo Visualization
- ✅ Gallery display with thumbnails
- ✅ Full-size image modal
- ✅ Zoom and navigation controls

### Requirement 6.1 - Responsive Design
- ✅ Mobile layout adaptations
- ✅ Touch-friendly interactions
- ✅ Responsive grid layouts

## Best Practices

### Test Structure
- Each test file focuses on a specific workflow or feature area
- Tests are organized by user scenarios, not technical implementation
- Comprehensive error scenarios are included alongside happy paths

### Mocking Strategy
- Mock external dependencies (Supabase, Next.js router)
- Use realistic test data that matches production schemas
- Simulate real user interactions and browser behaviors

### Assertions
- Test user-visible behavior, not implementation details
- Verify accessibility attributes and keyboard navigation
- Check responsive behavior across different screen sizes

### Performance
- Tests run in band (`--runInBand`) to avoid conflicts
- Use `waitFor` for async operations with appropriate timeouts
- Clean up mocks between tests to prevent interference

## Troubleshooting

### Common Issues

1. **Component Import Errors**
   - Ensure components are exported correctly (default vs named exports)
   - Check that all dependencies are properly mocked

2. **Async Test Failures**
   - Use `waitFor` for async operations
   - Increase timeout for slow operations
   - Ensure proper cleanup in `beforeEach`/`afterEach`

3. **Mock Conflicts**
   - Clear all mocks in `beforeEach`
   - Use `jest.clearAllMocks()` or specific mock resets
   - Avoid global state between tests

4. **Viewport Issues**
   - Reset viewport to default in cleanup
   - Trigger resize events after viewport changes
   - Use `act()` for React state updates

### Debugging Tips

1. Use `screen.debug()` to see rendered output
2. Add `console.log` statements in test utilities
3. Run single tests in isolation to identify conflicts
4. Check Jest configuration for proper setup files