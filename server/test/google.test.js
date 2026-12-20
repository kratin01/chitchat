import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import User from "../models/user.models.js";
import { profile } from "../profile.js";
import { googleConfig, googleHandler } from "../controllers/google.js";

process.env.JWT_SECRET = randomUUID();
process.env.GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com";

function setup() {
  const req = { cookies: {}, body: { credential: "test-input" } };
  const res = {
    code: 200, cookie(key, value) { req.cookies[key] = value; },
    clearCookie(key) { delete req.cookies[key]; },
    status(code) { this.code = code; return this; },
    json(data) { this.data = data; return this; },
  };
  googleConfig(req, res);
  const identity = { email_verified:true, sub:"synthetic-subject", nonce:res.data.nonce, name:"Example" };
  const handle = googleHandler(async (_credential, audience) => {
    assert.equal(audience, process.env.GOOGLE_CLIENT_ID);
    return identity;
  });
  return { req, res, identity, handle: () => handle(req,res) };
}

test("require verification and the browser challenge", async () => {
  for (const change of [{ email_verified:false }, { nonce:"unrelated" }, { sub:undefined }]) {
    const fixture = setup();
    Object.assign(fixture.identity, change);
    await fixture.handle();
    assert.equal(fixture.res.code,401);
    assert.equal(fixture.req.cookies.jwt,undefined);
  }
});

test("a new Google user chooses a username before any profile is created", async t => {
  const { req, res, handle, identity } = setup();
  t.mock.method(User, "findOne", () => ({ select: async () => null }));
  const create = t.mock.method(User, "create", async data => ({...data,_id:new Types.ObjectId()}));
  await handle();
  assert.equal(res.data.setup,true);
  assert.equal(create.mock.callCount(),0);
  Object.assign(req.body,{username:"example",fullName:"Example"});
  await handle();
  assert.equal(res.code,201);
  assert.equal(create.mock.calls[0].arguments[0].googleSub,identity.sub);
  assert.equal(res.data.googleLinked,true);
  assert.ok(req.cookies.jwt);
  assert.equal(req.cookies.chat_nonce,undefined);
  assert.equal(res.data.googleSub,undefined);
  await handle();
  assert.equal(res.code,401);
});

test("a returning Google user keeps the same profile and gets a new session", async t => {
  const {req,res,identity,handle} = setup();
  const user = {_id:new Types.ObjectId(),username:"oldname",googleSub:identity.sub};
  t.mock.method(User,"findOne", filter => {
    assert.deepEqual(filter,{googleSub:identity.sub});
    return {select:async()=>user};
  });
  await handle();
  assert.equal(res.data._id,user._id);
  assert.equal(res.data.username,"oldname");
  assert.ok(req.cookies.jwt);
});

test("link only to the signed-in profile, keeping its existing ID", async t => {
  const {req,res,identity,handle} = setup();
  req.user = {_id:new Types.ObjectId(),username:"local"};
  t.mock.method(User,"findOne",()=>({select:async()=>null}));
  t.mock.method(User,"findOneAndUpdate",(filter,update)=>{
    assert.equal(filter._id,req.user._id);
    assert.equal(update.$set.googleSub,identity.sub);
    return {select:async()=>({...req.user,googleSub:identity.sub})};
  });
  await handle();
  assert.equal(res.data._id,req.user._id);
  assert.equal(res.data.googleLinked,true);
});

test("a Google identity cannot replace or merge two profiles",async t=>{
  const {req,res,handle}=setup();
  req.user={_id:new Types.ObjectId()};
  t.mock.method(User,"findOne",()=>({select:async()=>({_id:new Types.ObjectId()})}));
  await handle();
  assert.equal(res.code,409);
  assert.equal(req.cookies.jwt,undefined);
});

test("public profiles exclude old avatar dependencies and private fields",()=>{
  const user = profile({password:randomUUID(),googleSub:"private",profilePic:"https://example.org/old",avatar:3});
  assert.equal(user.profilePic,"");
  assert.equal(user.avatar,3);
  assert.ok(!("password" in user || "googleSub" in user));
});

test("two tabs share an active challenge until sign-in", () => {
  const {req,res,identity} = setup();
  googleConfig(req,res);
  assert.equal(res.data.nonce, identity.nonce);
});
