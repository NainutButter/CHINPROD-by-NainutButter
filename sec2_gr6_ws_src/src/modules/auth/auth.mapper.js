function toPublicMember(row) {
  return {
    id: row.Member_Account_ID,
    username: row.Username,
    firstname: row.Firstname,
    lastname: row.LastName,
    email: row.Email,
    phone: row.Phone
  };
}

module.exports = { toPublicMember };
