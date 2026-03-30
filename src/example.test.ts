import "reflect-metadata";
import { ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
import { defineEntity, EntityRepository, MikroORM, p } from "@mikro-orm/sqlite";

class UserRepository extends EntityRepository<User> {}

const UserSchema = defineEntity({
  name: "User",
  tableName: "users",
  repository: () => UserRepository,
  properties: {
    id: p.integer().primary().autoincrement(),
    name: p.string(),
    email: p.string().unique(),
    deletedAt: p.datetime().nullable(),
  },
  // Adding `filters` causes TS7022, TS2310, and TS2506:
  //   - 'UserSchema' implicitly has type 'any' because it does not have a type annotation
  //     and is referenced directly or indirectly in its own initializer.
  //   - Type 'User' recursively references itself as a base type.
  //   - 'User' is referenced directly or indirectly in its own base expression.
  //
  // Removing `filters` (while keeping `repository`) resolves all three errors.
  filters: {
    softDelete: {
      name: "softDelete",
      cond: { deletedAt: null },
      default: true,
    },
  },
});

class User extends UserSchema.class {}
UserSchema.setClass(User);

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    dbName: ":memory:",
    entities: [User],
    metadataProvider: ReflectMetadataProvider,
    debug: ["query", "query-params"],
    allowGlobalContext: true, // only for testing
  });
  await orm.schema.refresh();
});

afterAll(async () => {
  await orm.close(true);
});

test("basic CRUD example", async () => {
  orm.em.create(User, { name: "Foo", email: "foo" });
  await orm.em.flush();
  orm.em.clear();

  const user = await orm.em.findOneOrFail(User, { email: "foo" });
  expect(user.name).toBe("Foo");
  user.name = "Bar";
  orm.em.remove(user);
  await orm.em.flush();

  const count = await orm.em.count(User, { email: "foo" });
  expect(count).toBe(0);
});
