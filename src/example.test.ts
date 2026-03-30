import "reflect-metadata";
import {
  Entity,
  PrimaryKey,
  Property,
  ManyToMany,
  ReflectMetadataProvider,
} from "@mikro-orm/decorators/legacy";
import { Collection } from "@mikro-orm/core";
import { MikroORM } from "@mikro-orm/libsql";

@Entity({ tableName: "authors" })
class Author {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;

  @ManyToMany(() => Book)
  books = new Collection<Book>(this);
}

@Entity({ tableName: "books" })
class Book {
  @PrimaryKey()
  id!: number;

  @Property()
  title!: string;

  @ManyToMany(() => Author, (author) => author.books)
  authors = new Collection<Author>(this);
}

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    dbName: ":memory:",
    entities: [Author, Book],
    metadataProvider: ReflectMetadataProvider,
    debug: ["query", "query-params"],
    allowGlobalContext: true, // only for testing
  });
  await orm.schema.refresh();
});

afterAll(async () => {
  await orm.close(true);
});

test("pivot join column names", async () => {
  const meta = orm.getMetadata().get(Author);
  const booksProp = meta.properties.books;

  expect(booksProp.joinColumns).toEqual(["author_id"]);
  expect(booksProp.inverseJoinColumns).toEqual(["book_id"]);
});
