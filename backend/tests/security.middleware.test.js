import test from "node:test";
import assert from "node:assert/strict";

import { authorizeRoles } from "../middleware/role.middleware.js";
import {
  attachTenantFilter,
  enforceTenantBody,
  enforceTenantParam,
} from "../middleware/tenant.middleware.js";

const createRes = () => {
  const res = {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      return this;
    },
  };

  return res;
};

test("authorizeRoles allows listed role", () => {
  const req = { user: { role: "admin" } };
  const res = createRes();
  let called = false;

  authorizeRoles("admin", "manager")(req, res, () => {
    called = true;
  });

  assert.equal(called, true);
  assert.equal(res.payload, null);
});

test("authorizeRoles blocks non-listed role with 403 envelope", () => {
  const req = { user: { role: "staff" } };
  const res = createRes();

  authorizeRoles("admin", "manager")(req, res, () => {
    throw new Error("next should not be called for forbidden role");
  });

  assert.equal(res.statusCode, 403);
  assert.equal(res.payload?.error?.message, "Forbidden: insufficient role");
  assert.equal(res.payload?.data, null);
  assert.equal(res.payload?.meta, null);
});

test("attachTenantFilter always injects tenantId + deletedAt null", () => {
  const req = { user: { tenantId: "tenant-123" } };
  let called = false;

  attachTenantFilter(req, {}, () => {
    called = true;
  });

  assert.equal(called, true);
  assert.deepEqual(req.tenantFilter, { tenantId: "tenant-123", deletedAt: null });
});

test("enforceTenantBody overrides incoming tenantId", () => {
  const req = {
    user: { tenantId: "tenant-secure" },
    body: { tenantId: "attacker-tenant", name: "x" },
  };

  enforceTenantBody(req, {}, () => {});

  assert.equal(req.body.tenantId, "tenant-secure");
});

test("enforceTenantParam blocks cross-tenant lookup", async () => {
  const req = {
    params: { id: "res-1" },
    user: { tenantId: "tenant-a" },
  };
  const res = createRes();

  const model = {
    async findOne(query) {
      assert.deepEqual(query, {
        _id: "res-1",
        tenantId: "tenant-a",
        deletedAt: null,
      });
      return null;
    },
  };

  await enforceTenantParam(model)(req, res, () => {
    throw new Error("next should not be called when resource is missing");
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.payload?.error?.message, "Resource not found");
});

test("enforceTenantParam attaches resource for same-tenant hit", async () => {
  const resource = { _id: "res-1", tenantId: "tenant-a" };
  const req = {
    params: { id: "res-1" },
    user: { tenantId: "tenant-a" },
  };
  const res = createRes();
  let called = false;

  const model = {
    async findOne() {
      return resource;
    },
  };

  await enforceTenantParam(model)(req, res, () => {
    called = true;
  });

  assert.equal(called, true);
  assert.equal(req.resource, resource);
});
