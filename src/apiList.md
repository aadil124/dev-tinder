# DevTinder APIs

# authRouter

- POST /signup
- POST /login
- POST /logout

# profileRouter

- GET /profile/view
- PATCH /profile/edit
- PATCH /profile/password

# connectionRequestRouter

- POST /request/send/:status/:userId // here status will be ignored or accepted
- POST /request/review/:status/:requestId // here status will be accepted or rejected

# userRouter

- GET /user/request
- GET /user/connections
