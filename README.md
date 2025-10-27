# ChatBox - Modern Real-time Social Chat Application

A beautiful, modern full-stack real-time chat application with social features, built with React, Socket.io, Express.js, and MongoDB. Features dark mode, responsive design, and production-ready deployment configurations.

## ✨ Features

### 🎨 Modern UI/UX
- **Dark/Light Mode** - Automatic theme switching with system preference detection
- **Responsive Design** - Works perfectly on desktop, tablet, and mobile
- **Modern Animations** - Smooth transitions and micro-interactions
- **Beautiful Typography** - Clean, readable fonts with proper hierarchy
- **Accessibility** - ARIA labels, keyboard navigation, and screen reader support

### 💬 Real-time Messaging
- **Instant Messaging** - Real-time chat with Socket.io
- **Emoji Support** - Built-in emoji picker
- **Message History** - Persistent message storage
- **Typing Indicators** - See when someone is typing
- **Online Status** - Know who's online

### 👥 Social Features
- **Follow System** - Send, accept, and reject follow requests
- **User Discovery** - Search and find new people
- **Suggested Users** - AI-powered user recommendations
- **Profile Management** - View followers, following, and requests
- **Notification System** - Real-time notifications for requests

### 🔒 Security & Performance
- **JWT Authentication** - Secure user authentication
- **Rate Limiting** - Protection against abuse
- **Input Validation** - Server-side validation
- **Error Handling** - Comprehensive error management
- **Production Ready** - Optimized for deployment

## 🚀 Quick Start

### Option 1: Docker (Recommended)
```bash
# Clone the repository
git clone <your-repo-url>
cd chatbox

# Set up environment variables
cp backend/env.example backend/.env
# Edit backend/.env with your MongoDB URI and JWT secret

# Start with Docker Compose
docker-compose up -d
```

### Option 2: Manual Setup
```bash
# Backend
cd backend
npm install
npm start

# Frontend (in another terminal)
cd frontend
npm install
npm start
```

Visit `http://localhost:3000` to see the application!

## 🛠 Tech Stack

### Frontend
- **React 18** - Modern React with hooks
- **Socket.io Client** - Real-time communication
- **React Router** - Client-side routing
- **CSS Variables** - Dynamic theming
- **Responsive Design** - Mobile-first approach

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **Socket.io** - Real-time communication
- **MongoDB** - NoSQL database
- **JWT** - Authentication
- **Helmet** - Security middleware
- **Rate Limiting** - API protection

### DevOps
- **Docker** - Containerization
- **Nginx** - Web server
- **Railway/Vercel** - Deployment platforms
- **MongoDB Atlas** - Cloud database

## 📱 Screenshots

### Light Mode
- Clean, modern interface with subtle shadows
- Intuitive navigation and user-friendly design
- Responsive layout that works on all devices

### Dark Mode
- Eye-friendly dark theme
- Consistent with system preferences
- Beautiful contrast and readability

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
NODE_ENV=production
PORT=5000
JWT_SECRET=your-super-secret-jwt-key
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database
FRONTEND_URL=https://your-frontend-domain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

#### Frontend (.env)
```env
REACT_APP_API_URL=https://your-backend-domain.com
```

## 🚀 Deployment

### Docker Deployment
```bash
docker-compose up -d
```

### Railway + Vercel
1. Deploy backend to Railway
2. Deploy frontend to Vercel
3. Configure environment variables

### Heroku
```bash
# Backend
heroku create your-backend-app
git subtree push --prefix backend heroku main

# Frontend
heroku create your-frontend-app
git subtree push --prefix frontend heroku main
```

For detailed deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).

## 📖 API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Follow System
- `GET /api/follow/search?query=...` - Search users
- `POST /api/follow/request/:userId` - Send follow request
- `POST /api/follow/accept/:userId` - Accept follow request
- `POST /api/follow/reject/:userId` - Reject follow request
- `POST /api/follow/unfollow/:userId` - Unfollow user

### Chat
- `GET /api/chat/conversations` - Get all conversations
- `GET /api/chat/messages/:userId` - Get messages with user

### Socket.io Events
- `sendMessage` - Send a message
- `receiveMessage` - Receive a message
- `typing` - User is typing
- `followRequestSent` - Follow request sent
- `newFollowRequest` - New follow request received

## 🎨 Customization

### Themes
The application uses CSS custom properties for theming. You can easily customize colors by modifying the CSS variables in `frontend/src/index.css`.

### Styling
- All components use modern CSS with flexbox/grid
- Responsive design with mobile-first approach
- Smooth animations and transitions
- Consistent spacing and typography

## 🔒 Security Features

- **JWT Authentication** - Secure token-based auth
- **Password Hashing** - Bcrypt for password security
- **Rate Limiting** - Protection against abuse
- **Input Validation** - Server-side validation
- **CORS Protection** - Configured origins
- **Helmet Security** - Security headers
- **Environment Variables** - Sensitive data protection

## 📊 Performance

- **Code Splitting** - Lazy loading for better performance
- **Image Optimization** - Optimized assets
- **Caching** - Proper cache headers
- **Compression** - Gzip compression enabled
- **CDN Ready** - Static assets optimization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- React team for the amazing framework
- Socket.io for real-time communication
- MongoDB for the database
- All open-source contributors

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Check the [deployment guide](./DEPLOYMENT.md)
- Review the troubleshooting section

---

**Made with ❤️ for the community**

