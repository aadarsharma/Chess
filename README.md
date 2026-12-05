# Chess

This is a web-based chess application built using web sockets for real-time gameplay. Players can connect to the application and play chess against each other, with moves being updated in real time.

## Screenshots

### Consider the first tab as Player1(White) and second tab as Player2(Black)

### Play Online
![Play Online](./frontend/images/1.png)
### Play Player1(White)
![Play(White)](./frontend/images/2.png)
- Only after another user comes online then it can played, the Player2(Black) also goes online
### Move made by Player2(White)
![Move(White)](./frontend/images/4.png)
- Move made by white player
### Move made by Player2(Black)
![Move Updated on another users page](./frontend/images/5.png)
- Move made by black player
### Move made by Player2(Black) updated on Player1(White) page
![Move](./frontend/images/6.png)
- Move made by black player and that also gets updated on white players web page


### System Architecture

![System Architecture](./frontend/images/chess.png)

## Features

- **Online play:** random opponents or private invite links, with moves updated in real time.
- **Time controls:** 1, 3+2, 5 and 10 minute clocks run by the server, or no clock.
- **In-game tools:** resign, draw offers and chat.
- **Practice:** play the computer at three levels, or two players on one screen.
- **Board:** drag or click to move, legal-move hints, captured pieces, move review, PGN copy, four themes and sounds.
- **Responsive Design:** works on both desktop and mobile.

## Technologies Used

- **Frontend:** React.js, TailwindCSS
- **Backend:** Node.js, WebSockets
- **WebSockets Library:** WS
- **Other Libraries:** Chess.js

## Installation

To run the application locally, follow these steps:

1. Clone the repository: `git clone https://github.com/aadarsharma/Chess.git`
2. Start the backend (listens on port 8080):
   ```sh
   cd backend
   npm install
   npm run build
   npm start
   ```
3. In a second terminal, start the frontend:
   ```sh
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173` in two browser tabs and click **Play** in each.

## Deployment

1. **Game server (Render):** create a new Blueprint from this repository; it uses `render.yaml`.
2. **Frontend (Vercel):** import this repository, set the root directory to `frontend`, and add the environment variable `VITE_WS_URL` with the server's address, starting with `wss://`.

## Usage

1. Play chess against your opponent, with moves being updated in real time.
2. The game ends on checkmate, draw, resignation, timeout, or when a player leaves.

## Future Improvements

- **Accounts and ratings**
- **Game History:** view past games and their outcomes.
- **Reconnection:** resume a game after losing the connection.

## Contributors

- [Aadarsh Sharma](https://github.com/aadarsharma)
