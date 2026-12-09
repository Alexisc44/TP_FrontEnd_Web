export class Member {
  id: number;
  name: string;
  firstname: string;
  age: number;
  role: string | null;

  constructor(
    id: number,
    name: string,
    firstname: string,
    age: number,
    role: string | null,
  ) {
    this.id = id;
    this.name = name;
    this.firstname = firstname;
    this.age = age;
    this.role = role;
  }
}
