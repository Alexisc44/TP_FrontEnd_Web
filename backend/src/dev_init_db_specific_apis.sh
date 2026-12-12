#!/bin/sh

#SCRIPT IA

token=""
script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
database="$script_dir/../mydatabase.db"

request() {
    method=${1}
    url=${2}
    expected_http_status=${3}
    parameters=${4}

    auth_header=""
    if [ -n "${token}" ]; then
        auth_header="Authorization: Bearer ${token}"
    fi

    if [ -z "${parameters}" ]; then
        if [ -n "${auth_header}" ]; then
            http_status=$(curl -X "${method}" -o /dev/null -s -w "%{http_code}" \
                -H "Accept: application/json" -H "${auth_header}" "${url}")
        else
            http_status=$(curl -X "${method}" -o /dev/null -s -w "%{http_code}" \
                -H "Accept: application/json" "${url}")
        fi
    else
        if [ -n "${auth_header}" ]; then
            http_status=$(curl -X "${method}" -d "${parameters}" -o /dev/null -s -w "%{http_code}" \
                -H "Accept: application/json" -H "${auth_header}" "${url}")
        else
            http_status=$(curl -X "${method}" -d "${parameters}" -o /dev/null -s -w "%{http_code}" \
                -H "Accept: application/json" "${url}")
        fi
    fi

    if [ "${http_status}" != "${expected_http_status}" ]; then
        echo "${method} ${url} ${parameters} ${http_status} while expecting ${expected_http_status}"
        exit 1
    fi
}

get() {
    request GET "${1}" "${2}" "${3}"
}

post() {
    request POST "${1}" "${2}" "${3}"
}

put() {
    request PUT "${1}" "${2}" "${3}"
}

delete() {
    request DELETE "${1}" "${2}" "${3}"
}

post http://localhost:3000/users 201 "firstname=John&lastname=Doe&age=23&password=test"
post http://localhost:3000/users 201 "firstname=Janette&lastname=Doe&age=32&password=test"
post http://localhost:3000/users 201 "firstname=Alice&lastname=Martin&age=28&password=test"
post http://localhost:3000/users 201 "firstname=Bob&lastname=Bernard&age=35&password=test"
post http://localhost:3000/users 201 "firstname=Clara&lastname=Petit&age=26&password=test"
post http://localhost:3000/users 201 "firstname=David&lastname=Roux&age=41&password=test"

post http://localhost:3000/associations 201 "idUsers[]=1&idUsers[]=2&name=Assoc1"
post http://localhost:3000/associations 201 "idUsers[]=1&idUsers[]=2&name=Assoc2"
post http://localhost:3000/associations 201 "idUsers[]=3&idUsers[]=4&idUsers[]=5&name=Assoc3"

NODE_PATH="$script_dir/../node_modules" node -e '
const Database = require("better-sqlite3");
const db = new Database(process.argv[1]);
const insert = db.prepare("INSERT OR IGNORE INTO role (name, userId, associationId) VALUES (?, ?, ?)");
insert.run("president", 1, 1);
insert.run("president", 1, 2);
insert.run("president", 3, 3);
insert.run("membre", 4, 3);
insert.run("membre", 5, 3);
db.close();
' "$database"

login_response=$(curl -s -X POST \
    -H "Accept: application/json" \
    -d "username=1&password=test" \
    http://localhost:3000/auth/login)

token=$(printf '%s' "${login_response}" | sed 's/.*"access_token":"\([^"]*\)".*/\1/')

if [ -z "${token}" ] || [ "${token}" = "${login_response}" ]; then
    echo "Login failed: ${login_response}"
    exit 1
fi

post http://localhost:3000/roles 201 "name=membre&idUser=2&idAssociation=1"
post http://localhost:3000/roles 201 "name=vice-president&idUser=2&idAssociation=2"

post http://localhost:3000/minutes 201 "content=Compte rendu Assoc1&idVoters[]=1&idVoters[]=2&date=12/12/2021&idAssociation=1"
post http://localhost:3000/minutes 201 "content=Assemblée Assoc2&idVoters[]=1&idVoters[]=2&date=25/12/2021&idAssociation=2"
post http://localhost:3000/minutes 201 "content=Réunion Assoc3&idVoters[]=3&idVoters[]=4&idVoters[]=5&date=30/12/2021&idAssociation=3"