# 🧪 Complete Testing Guide

This guide provides comprehensive testing procedures to ensure your Supabase migration is successful.

## 📋 Testing Checklist Overview

### Phase 1: Database & Authentication Testing
- [ ] Database connection and schema
- [ ] Row Level Security (RLS) policies
- [ ] User authentication flows
- [ ] Permission system validation

### Phase 2: Core Functionality Testing
- [ ] Lead management (CRUD operations)
- [ ] Customer management (CRUD operations)
- [ ] Communication tracking
- [ ] Follow-up system
- [ ] Dashboard and analytics

### Phase 3: Advanced Features Testing
- [ ] File upload and storage
- [ ] Real-time updates (if implemented)
- [ ] Email integration
- [ ] Data import/export
- [ ] User management

## 🔧 Phase 1: Database & Authentication Testing

### 1.1 Database Connection Test
```bash
# Test database connection
node -e "
const { supabase } = require('./src/lib/supabase/config');
supabase.from('users').select('count').then(console.log);
"
```

### 1.2 Authentication Flow Testing

#### Email/Password Authentication
1. **Sign Up Test**
   - [ ] Create new account with valid email/password
   - [ ] Verify email confirmation (if enabled)
   - [ ] Check user profile creation in database
   - [ ] Verify default permissions assignment

2. **Sign In Test**
   - [ ] Login with correct credentials
   - [ ] Login with incorrect password (should fail)
   - [ ] Login with non-existent email (should fail)
   - [ ] Verify JWT token generation
   - [ ] Check user session persistence

3. **Google OAuth Test** (if configured)
   - [ ] Initiate Google sign-in
   - [ ] Complete OAuth flow
   - [ ] Verify user profile creation/update
   - [ ] Check Gmail permissions (if needed)

#### Test Script for Authentication
```typescript
// auth-test.ts
import { authService } from './src/lib/supabase/auth'

async function testAuthentication() {
  console.log('🧪 Testing Authentication...')
  
  try {
    // Test sign up
    const signUpResult = await authService.signUp(
      'test@example.com',
      'testpassword123',
      { name: 'Test User', role: 'employee' }
    )
    console.log('✅ Sign up successful:', signUpResult.user?.email)
    
    // Test sign in
    const signInResult = await authService.signIn('test@example.com', 'testpassword123')
    console.log('✅ Sign in successful:', signInResult.user?.email)
    
    // Test get current user
    const currentUser = await authService.getCurrentUser()
    console.log('✅ Current user:', currentUser?.name)
    
    // Test sign out
    await authService.signOut()
    console.log('✅ Sign out successful')
    
  } catch (error) {
    console.error('❌ Authentication test failed:', error)
  }
}

testAuthentication()
```

### 1.3 Permission System Testing

#### Test User Roles and Permissions
```sql
-- Test RLS policies in Supabase SQL Editor

-- 1. Test as Developer (should see all data)
SELECT set_config('request.jwt.claims', '{"sub": "developer-user-id", "role": "developer"}', true);
SELECT COUNT(*) FROM leads; -- Should return all leads

-- 2. Test as Admin (should see subordinate data)
SELECT set_config('request.jwt.claims', '{"sub": "admin-user-id", "role": "admin"}', true);
SELECT COUNT(*) FROM leads WHERE assigned_to IN (SELECT id FROM users WHERE created_by_admin_id = 'admin-user-id');

-- 3. Test as Employee (should see only assigned data)
SELECT set_config('request.jwt.claims', '{"sub": "employee-user-id", "role": "employee"}', true);
SELECT COUNT(*) FROM leads WHERE assigned_to = 'employee-user-id';
```

## 🔧 Phase 2: Core Functionality Testing

### 2.1 Lead Management Testing

#### Create Lead Test
```typescript
// lead-test.ts
import { apiService } from './src/lib/supabase/api'

async function testLeadManagement() {
  console.log('🧪 Testing Lead Management...')
  
  try {
    // Create lead
    const newLead = await apiService.createLead({
      name: 'Test Lead',
      email: 'testlead@example.com',
      mobile: '+1234567890',
      city: 'Test City',
      company: 'Test Company',
      serviceTypes: ['training', 'wealth']
    })
    console.log('✅ Lead created:', newLead.id)
    
    // Get leads
    const leads = await apiService.getLeads()
    console.log('✅ Leads fetched:', leads.length)
    
    // Update lead
    const updatedLead = await apiService.updateLead(newLead.id, {
      status: 'follow_up',
      lead_status: 'warm'
    })
    console.log('✅ Lead updated:', updatedLead.status)
    
    // Delete lead
    await apiService.deleteLead(newLead.id)
    console.log('✅ Lead deleted')
    
  } catch (error) {
    console.error('❌ Lead management test failed:', error)
  }
}

testLeadManagement()
```

#### Manual Testing Checklist for Leads
- [ ] Create lead with all required fields
- [ ] Create lead with optional fields
- [ ] Update lead status
- [ ] Assign lead to different user
- [ ] Add/remove service types
- [ ] Search leads by name/email/mobile
- [ ] Filter leads by status
- [ ] Filter leads by assigned user
- [ ] Convert lead to customer
- [ ] Delete lead (with proper permissions)

### 2.2 Customer Management Testing

#### Customer CRUD Test
```typescript
// customer-test.ts
async function testCustomerManagement() {
  console.log('🧪 Testing Customer Management...')
  
  try {
    // Create customer
    const newCustomer = await apiService.createCustomer({
      name: 'Test Customer',
      email: 'testcustomer@example.com',
      mobile: '+1234567891',
      city: 'Test City',
      paymentStatus: 'completed',
      serviceTypes: ['equity', 'insurance']
    })
    console.log('✅ Customer created:', newCustomer.id)
    
    // Get customers
    const customers = await apiService.getCustomers()
    console.log('✅ Customers fetched:', customers.length)
    
    // Update customer
    const updatedCustomer = await apiService.updateCustomer(newCustomer.id, {
      next_renewal: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
    })
    console.log('✅ Customer updated')
    
    // Delete customer
    await apiService.deleteCustomer(newCustomer.id)
    console.log('✅ Customer deleted')
    
  } catch (error) {
    console.error('❌ Customer management test failed:', error)
  }
}
```

### 2.3 Communication Tracking Testing

#### Communication Test
```typescript
// communication-test.ts
async function testCommunications() {
  console.log('🧪 Testing Communications...')
  
  try {
    // Create a test lead first
    const lead = await apiService.createLead({
      name: 'Comm Test Lead',
      email: 'commtest@example.com',
      mobile: '+1234567892',
      city: 'Test City',
      serviceTypes: ['training']
    })
    
    // Create call record
    const callRecord = await apiService.createCommunication({
      leadId: lead.id,
      type: 'call',
      notes: 'Initial consultation call',
      duration: 30
    })
    console.log('✅ Call record created:', callRecord.id)
    
    // Create email record
    const emailRecord = await apiService.createCommunication({
      leadId: lead.id,
      type: 'email',
      emailSubject: 'Welcome to our services',
      emailBody: 'Thank you for your interest...',
      emailSent: true
    })
    console.log('✅ Email record created:', emailRecord.id)
    
    // Get communications
    const communications = await apiService.getCommunications(lead.id, 'lead')
    console.log('✅ Communications fetched:', communications.length)
    
    // Cleanup
    await apiService.deleteLead(lead.id)
    
  } catch (error) {
    console.error('❌ Communication test failed:', error)
  }
}
```

### 2.4 Follow-up System Testing

#### Follow-up Test
```typescript
// followup-test.ts
async function testFollowUps() {
  console.log('🧪 Testing Follow-ups...')
  
  try {
    // Create test lead
    const lead = await apiService.createLead({
      name: 'Followup Test Lead',
      email: 'followup@example.com',
      mobile: '+1234567893',
      city: 'Test City',
      serviceTypes: ['wealth']
    })
    
    // Create follow-up
    const followUp = await apiService.createFollowUp({
      leadId: lead.id,
      date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
      notes: 'Follow up on training program interest'
    })
    console.log('✅ Follow-up created:', followUp.id)
    
    // Get follow-ups
    const followUps = await apiService.getFollowUps({
      entityId: lead.id,
      entityType: 'lead'
    })
    console.log('✅ Follow-ups fetched:', followUps.length)
    
    // Mark as completed
    const completedFollowUp = await apiService.updateFollowUp(followUp.id, {
      is_completed: true
    })
    console.log('✅ Follow-up marked as completed')
    
    // Cleanup
    await apiService.deleteLead(lead.id)
    
  } catch (error) {
    console.error('❌ Follow-up test failed:', error)
  }
}
```

### 2.5 Dashboard Testing

#### Dashboard Data Test
```typescript
// dashboard-test.ts
async function testDashboard() {
  console.log('🧪 Testing Dashboard...')
  
  try {
    // Get dashboard stats
    const stats = await apiService.getDashboardStats()
    console.log('✅ Dashboard stats:', stats)
    
    // Get service type distribution
    const distribution = await apiService.getServiceTypeDistribution()
    console.log('✅ Service type distribution:', distribution)
    
    // Verify stats structure
    const expectedFields = ['leads', 'customers', 'pendingFollowUps', 'upcomingRenewals']
    const hasAllFields = expectedFields.every(field => stats.hasOwnProperty(field))
    
    if (hasAllFields) {
      console.log('✅ Dashboard stats structure is correct')
    } else {
      console.error('❌ Dashboard stats missing fields')
    }
    
  } catch (error) {
    console.error('❌ Dashboard test failed:', error)
  }
}
```

## 🔧 Phase 3: Advanced Features Testing

### 3.1 File Upload Testing

#### Storage Test
```typescript
// storage-test.ts
import { storageService } from './src/lib/supabase/storage'

async function testFileUpload() {
  console.log('🧪 Testing File Upload...')
  
  try {
    // Create a test file
    const testFile = new File(['test content'], 'test.txt', { type: 'text/plain' })
    
    // Upload file
    const uploadResult = await storageService.uploadFile(
      'uploads',
      `test/${Date.now()}_test.txt`,
      testFile
    )
    console.log('✅ File uploaded:', uploadResult.path)
    
    // Get public URL
    const publicUrl = storageService.getPublicUrl('uploads', uploadResult.path)
    console.log('✅ Public URL generated:', publicUrl)
    
    // Download file
    const downloadedFile = await storageService.downloadFile('uploads', uploadResult.path)
    console.log('✅ File downloaded, size:', downloadedFile.size)
    
    // Delete file
    await storageService.deleteFile('uploads', uploadResult.path)
    console.log('✅ File deleted')
    
  } catch (error) {
    console.error('❌ File upload test failed:', error)
  }
}
```

### 3.2 Real-time Features Testing

#### Real-time Test
```typescript
// realtime-test.ts
import { realtimeManager } from './src/lib/supabase/realtime'

async function testRealtime() {
  console.log('🧪 Testing Real-time Features...')
  
  try {
    // Subscribe to leads changes
    const channel = realtimeManager.subscribeToLeads((payload) => {
      console.log('✅ Real-time lead change received:', payload.eventType)
    })
    
    // Create a lead to trigger real-time update
    const lead = await apiService.createLead({
      name: 'Realtime Test Lead',
      email: 'realtime@example.com',
      mobile: '+1234567894',
      city: 'Test City',
      serviceTypes: ['training']
    })
    
    // Wait a moment for real-time update
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Update the lead
    await apiService.updateLead(lead.id, { status: 'follow_up' })
    
    // Wait for update
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Cleanup
    realtimeManager.unsubscribe('leads')
    await apiService.deleteLead(lead.id)
    
    console.log('✅ Real-time test completed')
    
  } catch (error) {
    console.error('❌ Real-time test failed:', error)
  }
}
```

## 🎯 Manual UI Testing Checklist

### Authentication UI
- [ ] Login form validation
- [ ] Error message display
- [ ] Loading states
- [ ] Redirect after login
- [ ] Logout functionality
- [ ] Google OAuth button (if enabled)

### Dashboard UI
- [ ] Statistics cards display correctly
- [ ] Charts render properly
- [ ] Data refreshes on navigation
- [ ] Responsive design on mobile
- [ ] Loading states

### Leads Management UI
- [ ] Lead list displays correctly
- [ ] Create lead form validation
- [ ] Edit lead functionality
- [ ] Delete confirmation dialog
- [ ] Search and filter functionality
- [ ] Pagination (if implemented)
- [ ] Service type selection

### Customers Management UI
- [ ] Customer list displays correctly
- [ ] Create customer form
- [ ] Edit customer functionality
- [ ] Renewal date display
- [ ] Engagement flags
- [ ] Service type management

### Communications UI
- [ ] Communication history display
- [ ] Add call record
- [ ] Add email record
- [ ] File attachment (if implemented)
- [ ] Communication filtering

### Follow-ups UI
- [ ] Follow-up list
- [ ] Create follow-up
- [ ] Mark as completed
- [ ] Calendar view (if implemented)
- [ ] Overdue highlighting

## 🚨 Error Scenarios Testing

### Test Error Handling
- [ ] Network disconnection
- [ ] Invalid API responses
- [ ] Permission denied scenarios
- [ ] File upload failures
- [ ] Database connection issues
- [ ] Authentication token expiry

### Performance Testing
- [ ] Large dataset handling (1000+ records)
- [ ] Concurrent user simulation
- [ ] File upload with large files
- [ ] Real-time updates with multiple users
- [ ] Mobile device performance

## 📊 Test Results Documentation

Create a test results document:

```markdown
# Test Results - [Date]

## Summary
- ✅ Passed: X tests
- ❌ Failed: Y tests
- ⚠️ Issues: Z tests

## Detailed Results

### Authentication
- [✅] Email/Password login
- [✅] User registration
- [❌] Google OAuth (Issue: redirect URL)

### Core Features
- [✅] Lead CRUD operations
- [✅] Customer CRUD operations
- [⚠️] Communication tracking (Minor UI issue)

### Issues Found
1. Google OAuth redirect URL needs updating
2. Communication form validation message unclear
3. Dashboard loading state too long

### Action Items
1. Fix Google OAuth configuration
2. Improve form validation messages
3. Optimize dashboard queries
```

## ✅ Final Validation

Before going live, ensure:
- [ ] All critical tests pass
- [ ] Performance is acceptable
- [ ] Security measures are in place
- [ ] Error handling works properly
- [ ] User experience is smooth
- [ ] Data integrity is maintained
- [ ] Backup and recovery tested

**Your application is ready for production when all tests pass! 🎉**
