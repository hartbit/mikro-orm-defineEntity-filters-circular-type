import {
  Collection,
  Entity,
  Filter,
  ManyToOne,
  MikroORM,
  OneToMany,
  PrimaryKey,
  Property,
} from "@mikro-orm/sqlite";

@Entity()
class Author {
  @PrimaryKey()
  id!: number;

  @Property()
  name: string;

  @OneToMany(() => Book, (book) => book.author)
  books = new Collection<Book>(this);

  constructor(name: string) {
    this.name = name;
  }
}

@Entity()
@Filter({ name: "soft-delete", cond: { deletedAt: null }, default: true })
class Book {
  @PrimaryKey()
  id!: number;

  @Property()
  name: string;

  @ManyToOne(() => Author)
  author!: Author;

  @Property({ columnType: "timestamp(3)", nullable: true })
  deletedAt?: Date;

  constructor(name: string) {
    this.name = name;
  }
}

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    dbName: ":memory:",
    entities: [Author, Book],
    debug: ["query", "query-params"],
    allowGlobalContext: true, // only for testing
  });
  await orm.schema.refreshDatabase();
});

afterAll(async () => {
  await orm.close(true);
});

test("my test", async () => {
  const author = orm.em.create(Author, { name: "Stephen King" });
  orm.em.create(Book, { name: "It", author, deletedAt: new Date() });
  await orm.em.flush();
  orm.em.clear();

  const books = await orm.em.findAll(Book);
  expect(books).toHaveLength(0);

  const [authors, authorCount] = await orm.em.findAndCount(
    Author,
    { books: { name: "It" } },
    { populate: ["books"] }
  );
  expect(authors).toHaveLength(authorCount);
});
