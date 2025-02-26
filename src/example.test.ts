import {
  Collection,
  Entity,
  Filter,
  LoadStrategy,
  ManyToOne,
  MikroORM,
  OneToMany,
  OneToOne,
  PrimaryKey,
  Property,
  Rel,
} from "@mikro-orm/sqlite";

@Entity()
@Filter({ name: "softDelete", cond: { deletedAt: null }, default: true })
export class Author {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;

  @OneToMany(() => Book, (book) => book.author)
  books = new Collection<Book>(this);

  @Property({ nullable: true })
  deletedAt?: Date;
}

@Entity()
export class Book {
  @PrimaryKey()
  id!: number;

  @Property()
  title!: string;

  @ManyToOne(() => Author)
  author!: Author;

  @OneToOne(() => Cover, (cover) => cover.book)
  cover?: Rel<Cover>;
}

@Entity()
export class Cover {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;

  @OneToOne(() => Book, (book) => book.cover, { owner: true, nullable: true })
  book!: Book | null;
}

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    dbName: ":memory:",
    entities: [Author, Book, Cover],
    debug: ["query", "query-params"],
    allowGlobalContext: true, // only for testing
  });
  await orm.schema.refreshDatabase();
});

afterAll(async () => {
  await orm.close(true);
});

test("basic example", async () => {
  const author = orm.em.create(Author, { name: "John Doe" });
  orm.em.create(Book, { title: "Book 1", author });
  await orm.em.flush();
  orm.em.clear();

  await orm.em.find(
    Author,
    {},
    { populate: ["books"], strategy: LoadStrategy.SELECT_IN }
  );
});
