/** "Hamza R." from "Hamza Rafiq": what other people see of a customer's name. */
export const shortName = (name: string) => {
  const [first = '', last] = name.trim().split(/\s+/);
  return last ? `${first} ${last[0]}.` : first;
};
