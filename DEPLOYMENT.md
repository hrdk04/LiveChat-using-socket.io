# ChatBox Deployment Guide

This guide covers multiple deployment options for the ChatBox application.

## Prerequisites

- Node.js 16+ and npm 8+
- MongoDB database (MongoDB Atlas recommended)
- Git repository

## Environment Variables

### Backend (.env)
```env
NODE_ENV=production
PORT=5000
JWT_SECRET=your-super-secret-jwt-key
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database
FRONTEND_URL=https://your-frontend-domain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Frontend (.env)
```env
REACT_APP_API_URL=https://your-backend-domain.com
```

## Deployment Options

### 1. Docker Deployment (Recommended)

#### Using Docker Compose
```bash
# Clone the repository
git clone <your-repo-url>
cd chatbox

# Set up environment variables
cp backend/env.example backend/.env
# Edit backend/.env with your values

# Build and start services
docker-compose up -d

# Check logs
docker-compose logs -f
```

#### Using Docker directly
```bash
# Backend
cd backend
docker build -t chatbox-backend .
docker run -p 5000:5000 --env-file .env chatbox-backend

# Frontend
cd frontend
docker build -t chatbox-frontend .
docker run -p 80:80 chatbox-frontend
```

### 2. Railway Deployment

#### Backend
1. Connect your GitHub repository to Railway
2. Select the backend folder as the root directory
3. Add environment variables in Railway dashboard
4. Deploy automatically on push

#### Frontend
1. Create a new Railway project
2. Select the frontend folder
3. Add build command: `npm run build`
4. Add start command: `npx serve -s build`
5. Add environment variables

### 3. Vercel + Railway

#### Backend (Railway)
1. Deploy backend to Railway following steps above
2. Note the Railway URL

#### Frontend (Vercel)
1. Connect GitHub repository to Vercel
2. Set root directory to `frontend`
3. Add environment variable:
   - `REACT_APP_API_URL` = your Railway backend URL
4. Deploy

### 4. Heroku Deployment

#### Backend
```bash
# Install Heroku CLI
# Login to Heroku
heroku login

# Create app
heroku create your-backend-app-name

# Add environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret
heroku config:set MONGODB_URI=your-mongodb-uri
heroku config:set FRONTEND_URL=https://your-frontend-url.com

# Deploy
git subtree push --prefix backend heroku main
```

#### Frontend
```bash
# Create app
heroku create your-frontend-app-name

# Add buildpack
heroku buildpacks:set https://github.com/mars/create-react-app-buildpack

# Add environment variables
heroku config:set REACT_APP_API_URL=https://your-backend-url.com

# Deploy
git subtree push --prefix frontend heroku main
```

### 5. Netlify + Railway

#### Backend (Railway)
Follow Railway deployment steps above.

#### Frontend (Netlify)
1. Connect GitHub repository to Netlify
2. Set build command: `cd frontend && npm run build`
3. Set publish directory: `frontend/build`
4. Add environment variable:
   - `REACT_APP_API_URL` = your Railway backend URL
5. Deploy

## Production Checklist

### Security
- [ ] Change default JWT secret
- [ ] Use HTTPS in production
- [ ] Set up proper CORS origins
- [ ] Enable rate limiting
- [ ] Use environment variables for secrets

### Performance
- [ ] Enable gzip compression
- [ ] Set up CDN for static assets
- [ ] Configure caching headers
- [ ] Monitor application performance

### Monitoring
- [ ] Set up health checks
- [ ] Configure logging
- [ ] Set up error tracking
- [ ] Monitor database performance

### Database
- [ ] Use MongoDB Atlas or production MongoDB
- [ ] Set up database backups
- [ ] Configure connection pooling
- [ ] Monitor database performance

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Ensure `FRONTEND_URL` is set correctly in backend
   - Check that frontend URL matches exactly

2. **Socket.io Connection Issues**
   - Verify WebSocket support on hosting platform
   - Check firewall settings

3. **Build Failures**
   - Ensure Node.js version compatibility
   - Check for missing dependencies

4. **Database Connection Issues**
   - Verify MongoDB URI format
   - Check network access and IP whitelist

### Health Checks

Backend: `GET /health`
Frontend: `GET /health` (nginx)

### Logs

```bash
# Docker
docker-compose logs -f backend
docker-compose logs -f frontend

# Railway
railway logs

# Heroku
heroku logs --tail
```

## Scaling

### Horizontal Scaling
- Use load balancer for multiple backend instances
- Configure sticky sessions for Socket.io
- Use Redis for session storage

### Database Scaling
- Use MongoDB replica sets
- Implement read replicas
- Consider sharding for large datasets

## Maintenance

### Updates
1. Test updates in staging environment
2. Backup database before updates
3. Deploy during low-traffic periods
4. Monitor application after deployment

### Backups
- Set up automated database backups
- Store backups in multiple locations
- Test restore procedures regularly

## Support

For issues and questions:
- Check application logs
- Review environment variables
- Verify network connectivity
- Test API endpoints manually
