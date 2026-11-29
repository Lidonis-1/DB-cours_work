import "node:process";
process.loadEnvFile(".env");

import { describe, it, after } from "node:test";
import assert from "node:assert/strict";

import { PrismaClient } from "../../src/generated/prisma/client.js";
import { Scenario1Repository } from "../../src/repositories/scenario_1.js";
import { Scenario1Service } from "../../src/services/scenario_1.js";

const prisma = new PrismaClient();
const repository = new Scenario1Repository(prisma);
const service = new Scenario1Service(repository);

const testPassports = ["AA111111", "AA222222", "AA990011"];
const testPhones = ["+380501112233", "+380504445566", "+380991112233"];
const testCities = ["ТестовеМісто_1"];

function failShort(message) {
  const shortErr = new Error(message);
  shortErr.name = "";
  delete shortErr.stack;
  throw shortErr;
}

describe("Scenario 1: додавання 2 записів власників і реєстрація нерухомості", () => {
    
});