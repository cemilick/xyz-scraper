const fastify = require("fastify")({
  logger: false,
});

const getConfig = require("../src/config/main");

console.log("Starting API Server...");

function routes (fastify, opts, done, model) {
  fastify.get("/getTransactions", async (request, reply) => {
    await model.setBalance();
    return {
      success: true,
      transactions: (await model.getTransactions()) || [],
    };
  });
  done();
};

async function start(model) {
  try {
    let configDB = await getConfig();

    await fastify.register((fastify, opts, done) => {
      
      return routes(fastify, opts, done, model);
    });

    await fastify.listen({
      port: configDB.account.api_server_port,
    });

    console.info(
      `API Server Started: in port : ${configDB.account.api_server_port}`
    );
  } catch (error) {
    console.error(error);
    fastify.log.error(error);
    process.exit(1);
  }
}

module.exports = start;
