# Hotel Management System - Angular Frontend

## Overview
This is a comprehensive Angular 17.3.7 frontend application for a Hotel Management System with complete API integration to the Spring Boot backend.

## Features Implemented

### Authentication
- ✅ Login with JWT authentication
- ✅ Registration with validation
- ✅ Password encryption
- ✅ Forgot/Reset password
- ✅ Role-based access (Customer, Admin, Staff)

### Customer Features
- ✅ Home page with search functionality
- ✅ Room search and availability
- ✅ Room details view
- ✅ Booking management
- ✅ Payment processing
- ✅ Invoice generation
- ✅ Booking history
- ✅ Complaint registration and tracking
- ✅ Profile management

### Admin Features
- ✅ Dashboard with statistics
- ✅ Room management (CRUD operations)
- ✅ Booking management
- ✅ User management
- ✅ Complaint management
- ✅ Reports and analytics

### Staff Features
- ✅ Complaint management
- ✅ Booking assistance

## Project Structure

```
hotel-frontend/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   ├── login/
│   │   │   │   └── register/
│   │   │   ├── customer/
│   │   │   │   ├── home/
│   │   │   │   ├── search-rooms/
│   │   │   │   ├── room-details/
│   │   │   │   ├── booking/
│   │   │   │   ├── payment/
│   │   │   │   ├── my-bookings/
│   │   │   │   ├── profile/
│   │   │   │   └── complaints/
│   │   │   ├── admin/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── room-management/
│   │   │   │   ├── booking-management/
│   │   │   │   └── user-management/
│   │   │   └── staff/
│   │   │       └── staff-dashboard/
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   ├── room.service.ts
│   │   │   ├── booking.service.ts
│   │   │   ├── user.service.ts
│   │   │   ├── complaint.service.ts
│   │   │   ├── payment.service.ts
│   │   │   └── admin.service.ts
│   │   ├── models/
│   │   │   ├── user.model.ts
│   │   │   ├── room.model.ts
│   │   │   ├── booking.model.ts
│   │   │   ├── complaint.model.ts
│   │   │   └── payment.model.ts
│   │   ├── guards/
│   │   │   ├── auth.guard.ts
│   │   │   └── admin.guard.ts
│   │   ├── interceptors/
│   │   │   └── auth.interceptor.ts
│   │   ├── app.component.ts
│   │   ├── app.config.ts
│   │   └── app.routes.ts
│   ├── environments/
│   │   ├── environment.ts
│   │   └── environment.development.ts
│   ├── styles.scss
│   └── index.html
├── angular.json
├── package.json
└── tsconfig.json
```

## Installation

1. Navigate to the project directory:
```bash
cd hotel-frontend
```

2. Install dependencies:
```bash
npm install
```

3. Update API URL in environment files if needed:
```typescript
// src/environments/environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api'
};
```

## Running the Application

### Development Server
```bash
npm start
# or
ng serve
```

Navigate to `http://localhost:4200/`

### Build for Production
```bash
npm run build
# or
ng build --configuration production
```

## API Integration

All services are configured to communicate with the Spring Boot backend:

### Base URL
- Development: `http://localhost:8080/api`
- Production: Configure in `environment.prod.ts`

### Authentication
- JWT tokens are automatically attached to requests via HTTP interceptor
- Tokens are stored in localStorage
- Auto-redirect to login on 401 responses

### API Endpoints

#### Auth Service
- POST `/auth/register` - User registration
- POST `/auth/login` - User login
- POST `/auth/logout` - User logout
- POST `/auth/forgot-password` - Forgot password
- POST `/auth/reset-password` - Reset password
- POST `/auth/change-password` - Change password

#### Room Service
- GET `/rooms` - Get all rooms (paginated)
- GET `/rooms/{id}` - Get room by ID
- POST `/rooms/search` - Search available rooms
- POST `/rooms` - Create room (Admin)
- PUT `/rooms/{id}` - Update room (Admin)
- DELETE `/rooms/{id}` - Delete room (Admin)
- POST `/rooms/bulk-upload` - Bulk upload rooms (Admin)

#### Booking Service
- GET `/bookings` - Get all bookings (Admin)
- GET `/bookings/my-bookings` - Get user bookings
- GET `/bookings/{id}` - Get booking by ID
- POST `/bookings` - Create booking
- PUT `/bookings/{id}` - Update booking
- PUT `/bookings/{id}/cancel` - Cancel booking
- GET `/bookings/{id}/invoice` - Download invoice

#### User Service
- GET `/users/profile` - Get user profile
- PUT `/users/profile` - Update profile
- GET `/users` - Get all users (Admin)
- POST `/users` - Create user (Admin)
- PUT `/users/{id}` - Update user (Admin)
- PUT `/users/{id}/deactivate` - Deactivate user (Admin)

#### Complaint Service
- GET `/complaints/my-complaints` - Get user complaints
- GET `/complaints` - Get all complaints (Admin/Staff)
- POST `/complaints` - Create complaint
- PUT `/complaints/{id}/status` - Update complaint status
- PUT `/complaints/{id}/assign` - Assign complaint (Admin)

#### Payment Service
- POST `/payments/process` - Process payment
- GET `/payments/booking/{bookingId}` - Get payment by booking
- GET `/payments/invoice/{bookingId}` - Get invoice
- GET `/payments/invoice/{bookingId}/download` - Download invoice PDF

## Component Details

### Login Component
- Form validation
- Error handling
- Account lockout after 5 failed attempts
- Role-based redirection

### Register Component
- Comprehensive validation
- Password strength requirements
- Country code selection
- Success confirmation with user ID

### Home Component
- Welcome message with user name
- Room search form
- Navigation menu
- Date validation

### Search Rooms Component
- Display available rooms
- Filtering and sorting
- Price range filter
- Amenities filter
- Book now functionality

### Room Details Component
- Room information display
- Image gallery
- Amenities list
- Booking form
- Price calculation

### Booking Component
- Booking confirmation
- Guest details
- Special requests
- Payment method selection

### Payment Component
- Secure payment form
- Card validation
- Payment processing
- Success/failure handling

### My Bookings Component
- Upcoming bookings
- Past bookings
- Booking details
- Modify/cancel options
- Download invoice

### Profile Component
- View profile
- Edit profile
- Change password
- Validation

### Complaints Component
- Register complaint
- View complaints
- Track status
- Reopen/confirm resolution

### Admin Dashboard
- Statistics overview
- Charts and graphs
- Quick actions
- Recent activities

### Room Management (Admin)
- List rooms
- Add/edit/delete rooms
- Search and filter
- Bulk upload

### Booking Management (Admin)
- View all bookings
- Search bookings
- Update status
- Cancel bookings

### User Management (Admin)
- List users
- Add/edit users
- Activate/deactivate
- Reset passwords

## Validation Rules

### Registration
- Name: Min 3 chars, letters only
- Email: Valid email format, unique
- Mobile: 8-10 digits, unique
- Address: Min 10 chars
- Username: Min 5 chars, no spaces, unique
- Password: Min 8 chars, uppercase, lowercase, number, special char

### Room Search
- Check-in: Future date
- Check-out: After check-in
- Adults: 1-10
- Children: 0-5

### Payment
- Cardholder name: 3-50 chars, letters only
- Card number: 16 digits
- Expiry: Future date (MM/YY)
- CVV: 3-4 digits

## Security Features

- JWT authentication
- HTTP interceptor for token injection
- Route guards (auth, admin)
- Password encryption
- XSS protection
- CSRF protection

## Styling

- SCSS for styling
- Responsive design
- Mobile-friendly
- Modern UI/UX
- Consistent color scheme
- Accessibility compliant

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Development Guidelines

### Code Style
- Use TypeScript strict mode
- Follow Angular style guide
- Use reactive forms
- Implement proper error handling
- Add loading states

### Component Structure
- Standalone components
- Lazy loading for routes
- Service injection
- Proper lifecycle hooks

### State Management
- Services for shared state
- RxJS for reactive programming
- BehaviorSubject for user state

## Testing

```bash
# Unit tests
npm test

# E2E tests
npm run e2e

# Code coverage
npm run test:coverage
```

## Deployment

### Build
```bash
ng build --configuration production
```

### Deploy to Server
1. Copy `dist/hotel-frontend` to web server
2. Configure server for SPA routing
3. Set environment variables
4. Enable HTTPS

### Docker
```dockerfile
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist/hotel-frontend /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## Troubleshooting

### Common Issues

1. **CORS errors**
   - Configure backend CORS settings
   - Check API URL in environment

2. **401 Unauthorized**
   - Check token expiration
   - Verify token in localStorage
   - Check interceptor configuration

3. **Build errors**
   - Clear node_modules and reinstall
   - Check Angular CLI version
   - Verify TypeScript version

## Future Enhancements

- [ ] Real-time notifications
- [ ] Chat support
- [ ] Multi-language support
- [ ] Dark mode
- [ ] Progressive Web App (PWA)
- [ ] Advanced analytics
- [ ] Email notifications
- [ ] SMS notifications
- [ ] Social media login
- [ ] Payment gateway integration

## Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create pull request

## License

This project is licensed under the MIT License.

## Support

For support, email support@hotelmanagement.com or create an issue in the repository.

## Authors

- Development Team

## Acknowledgments

- Angular team for the framework
- Spring Boot team for backend framework
- Design inspiration from modern hotel booking platforms
