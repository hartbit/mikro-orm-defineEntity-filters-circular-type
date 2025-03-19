import {
  Collection,
  ManyToOne,
  OneToMany,
  Property,
  Ref,
  wrap,
} from "@mikro-orm/core";
import { Entity, MikroORM, PrimaryKey } from "@mikro-orm/sqlite";

@Entity()
class Author {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;

  @OneToMany(() => Book, (book) => book.author)
  books: Collection<Book> = new Collection<Book>(this);

  @ManyToOne(() => Author, { nullable: true, ref: true })
  mentor!: Ref<Author> | null;

  @OneToMany(() => Author, (author) => author.mentor)
  mentee: Collection<Author> = new Collection<Author>(this);
}

@Entity()
class Book {
  @PrimaryKey()
  id!: number;

  @ManyToOne(() => Author, { ref: true })
  author!: Ref<Author>;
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

test("basic CRUD example", async () => {
  let author = orm.em.create(Author, { name: "Stephen" });
  author.mentor = wrap(author).toReference();
  orm.em.create(Book, { author: author });
  await orm.em.flush();
  orm.em.clear();

  author = await orm.em.findOneOrFail(Author, { name: "Stephen" });
  const loadedAuthor = await orm.em.populate(author, ["mentor.books"]);
  expect(loadedAuthor.mentor?.$.books).toHaveLength(1);
});
