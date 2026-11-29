import "node:process";
process.loadEnvFile(".env");

import { describe, it, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../src/generated/prisma/client.js";
import { Scenario3Repository } from "../../src/repositories/scenario_3.js";
import { Scenario3Service } from "../../src/services/scenario_3.js";

const prisma = new PrismaClient();
const repository = new Scenario1Repository(prisma);
const service = new Scenario1Service(repository);

function failShort(message) {
  const shortErr = new Error(message);
  shortErr.name = "";
  delete shortErr.stack;
  throw shortErr;
}

describe("Scenario 3:", () => {

});