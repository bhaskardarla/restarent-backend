const { createServer } = require('./app');

const port = process.env.PORT || 3000;
const server = createServer();

server.listen(port, () => {
  console.log(`Restaurant backend is running on port ${port}`);
});
