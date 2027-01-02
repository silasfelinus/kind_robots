import { adminHeaders, getApiEnv } from '../../support/api-auth'
/* eslint-disable @typescript-eslint/no-unused-expressions */
// cypress/e2e/api/users.cy.ts

describe('User Management API Tests', () => {
  const testBaseUrl = Cypress.config('baseUrl') || 'http://localhost:3000'
  let baseUrl = `${testBaseUrl}/api/users`
  let authUrl = `${testBaseUrl}/api/auth`
  let apiKey = ''

  let createdUserId: number | undefined
  let uniqueUsername = ''
  let createdUserToken = ''
  let authToken = ''

  const expectUpdatedMsg = (msg: string) => {
    expect(msg.toLowerCase()).to.match(/user updated/)
  }

  const login = (username: string, password = 'testtest12') =>
    cy.request({
      method: 'POST',
      url: `${authUrl}/login`,
      headers: {
        'Content-Type': 'application/json',
      },
      body: {
        username,
        password,
      },
      failOnStatusCode: false,
    })

  const captureLoginToken = (response: Cypress.Response<any>) => {
    const token = response.body?.data?.token || response.body?.token

    expect(token, 'login token')
      .to.be.a('string')
      .and.have.length.greaterThan(10)

    authToken = token
    createdUserToken = token
  }

  // Belt-and-braces: the 'Delete User by ID' test at the end is the happy-path
  // cleanup, but it never runs if an earlier test fails. Queue an admin DELETE
  // for the after:run sweep the moment the user exists (404 = already gone).
  const registerAfterRunCleanup = () =>
    getApiEnv().then(({ apiBase, adminToken }) => {
      expect(createdUserId, 'created user id').to.be.a('number')
      return cy.task(
        'cypressCleanup:register',
        {
          label: `users.cy.ts user ${createdUserId}`,
          method: 'DELETE',
          url: `${apiBase}/users/${createdUserId}`,
          headers: adminHeaders(adminToken),
          expectedStatuses: [200, 202, 204, 404],
        },
        { log: false },
      )
    })

  before(() => {
    cy.env(['BASE_URL', 'AUTH_URL', 'API_KEY']).then((env) => {
      const rawBaseUrl = String(env.BASE_URL || `${testBaseUrl}/api/users`)
      const rawAuthUrl = String(env.AUTH_URL || `${testBaseUrl}/api/auth`)

      baseUrl = rawBaseUrl.replace(/\/+$/, '')
      authUrl = rawAuthUrl.replace(/\/+$/, '')
      apiKey = String(env.API_KEY || '')

      expect(baseUrl, 'BASE_URL').to.be.a('string').and.not.be.empty
      expect(authUrl, 'AUTH_URL').to.be.a('string').and.not.be.empty
      expect(apiKey, 'API_KEY').to.be.a('string').and.not.be.empty
    })

    cy.then(() => {
      // Keep every identity this spec creates inside the `cypress-` namespace
      // (username AND email) so the server orphan sweep
      // (POST /api/users/cypress-cleanup) can always find it -- even after the
      // rename test below changes the username. The old `testuser<ts>` /
      // `updateduser<ts>` names were invisible to that sweep, so any failure
      // between register and the final delete test leaked a real account into
      // the public user directory on kindrobots.org.
      uniqueUsername = `cypress-user-users-${Date.now()}`
      const userEmail = `${uniqueUsername}@example.com`

      cy.request({
        method: 'POST',
        url: `${baseUrl}/register`,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: {
          username: uniqueUsername,
          email: userEmail,
          password: 'testtest12',
        },
        failOnStatusCode: false,
      })
        .then((response) => {
          expect(
            response.status,
            `register status: ${response.status} ${JSON.stringify(response.body)}`,
          ).to.be.oneOf([200, 201, 409])

          if (response.status === 409) {
            return login(uniqueUsername).then((loginRes) => {
              expect(loginRes.status).to.eq(200)
              expect(loginRes.body?.success).to.eq(true)

              createdUserId = loginRes.body?.data?.user?.id
              captureLoginToken(loginRes)
            })
          }

          expect(response.body).to.have.property('success', true)
          expect(response.body).to.have.property('user')

          createdUserId = response.body.user.id

          expect(createdUserId).to.be.a('number')
        })
        .then(() => registerAfterRunCleanup())
        .then(() => {
          return login(uniqueUsername).then((res) => {
            expect(
              res.status,
              `login status: ${res.status} ${JSON.stringify(res.body)}`,
            ).to.eq(200)
            expect(res.body).to.have.property('success', true)

            captureLoginToken(res)
          })
        })
    })
  })

  context('User Retrieval Tests', () => {
    it('Get All Users', () => {
      cy.request({
        method: 'GET',
        url: baseUrl,
        headers: {
          Accept: 'application/json',
          'x-api-key': apiKey,
        },
      }).then((response) => {
        expect(response.status).to.eq(200)
        expect(response.body).to.have.property('success', true)
        expect(response.body).to.have.property('message').that.is.a('string')
        expect(response.body)
          .to.have.nested.property('data')
          .that.is.an('array').that.is.not.empty

        const privateFields = [
          'birthday',
          'city',
          'state',
          'country',
          'timezone',
          'name',
          'email',
          'emailVerified',
          'showMature',
          'mana',
          'tokens',
          'earnedTokens',
          'password',
          'apiKey',
          'token',
        ]
        for (const entry of response.body.data) {
          expect(entry).to.have.property('id')
          expect(entry).to.have.property('username')
          for (const field of privateFields) {
            expect(entry).to.not.have.property(field)
          }
        }
      })
    })

    it('Get User by ID with Authentication', () => {
      expect(createdUserId).to.exist
      expect(createdUserToken).to.be.a('string').and.not.be.empty

      cy.request({
        method: 'GET',
        url: `${baseUrl}/${createdUserId}`,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${createdUserToken}`,
        },
      }).then((response) => {
        expect(response.status).to.eq(200)
        expect(response.body).to.have.property('success', true)
        expect(response.body).to.have.property('message').that.is.a('string')
        expect(response.body).to.have.nested.property('data.id', createdUserId)
      })
    })

    it('Get Usernames', () => {
      cy.request({
        method: 'GET',
        url: `${baseUrl}/usernames`,
        headers: {
          Accept: 'application/json',
          'x-api-key': apiKey,
        },
      }).then((response) => {
        expect(response.status).to.eq(200)
        expect(response.body.success).to.be.true
        expect(response.body.data)
          .to.be.an('array')
          .and.to.include(uniqueUsername)
      })
    })
  })

  context('User Update Tests', () => {
    it('Attempt to Update User by ID without Authentication (expect 403)', () => {
      expect(createdUserId).to.exist

      const newUsername = `cypress-user-unauthorized-${Date.now()}`

      cy.request({
        method: 'PATCH',
        url: `${baseUrl}/${createdUserId}`,
        headers: {
          Accept: 'application/json',
        },
        body: {
          username: newUsername,
        },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.eq(403)
        expect(response.body).to.have.property('success', false)
        expect(response.body)
          .to.have.property('message')
          .that.includes('You do not have permission to update this user')
      })
    })

    it('Update User by ID with New Username (with auth)', () => {
      expect(createdUserId).to.exist
      expect(createdUserToken).to.be.a('string').and.not.be.empty

      const newUsername = `cypress-user-renamed-${Date.now()}`

      cy.request({
        method: 'PATCH',
        url: `${baseUrl}/${createdUserId}`,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${createdUserToken}`,
        },
        body: {
          username: newUsername,
        },
      })
        .then((response) => {
          expect(response.status).to.eq(200)
          expect(response.body).to.have.property('success', true)
          expectUpdatedMsg(response.body.message)
          expect(response.body.data.username).to.eq(newUsername)

          uniqueUsername = newUsername
        })
        .then(() => {
          return login(uniqueUsername).then((res) => {
            expect(res.status).to.eq(200)
            expect(res.body?.success).to.eq(true)

            captureLoginToken(res)
          })
        })
    })

    it('ignores privileged fields on self-service update', () => {
      expect(createdUserId).to.exist
      expect(createdUserToken).to.be.a('string').and.not.be.empty

      const newBio = `allowlisted-bio-${Date.now()}`

      cy.request({
        method: 'PATCH',
        url: `${baseUrl}/${createdUserId}`,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${createdUserToken}`,
        },
        // A self-service caller tries to escalate alongside a legit edit. The
        // allowlist writes only `bio`; privilege/economy/membership fields are
        // silently ignored, never persisted.
        body: {
          bio: newBio,
          Role: 'ADMIN',
          karma: 999999,
          mana: 999999,
          isMember: true,
          isRestricted: false,
        },
      }).then((response) => {
        expect(response.status, JSON.stringify(response.body)).to.eq(200)
        expect(response.body.success).to.eq(true)
        expect(response.body.data.bio).to.eq(newBio)
        expect(response.body.data.Role).to.not.eq('ADMIN')
        expect(response.body.data.karma).to.not.eq(999999)
        expect(response.body.data.mana).to.not.eq(999999)
        expect(response.body.data.isMember).to.eq(false)
        expect(response.body.data).to.not.have.property('password')
        expect(response.body.data).to.not.have.property('apiKey')
        expect(response.body.data).to.not.have.property('token')
        expect(response.body.data).to.not.have.property('UserRoles')
        expect(response.body.data.roles)
          .to.be.an('array')
          .and.to.include(response.body.data.Role)
      })
    })
  })

  context('Authentication and Error Handling Tests', () => {
    it('User Authentication with Correct Credentials', () => {
      return login(uniqueUsername).then((response) => {
        expect(response.status).to.eq(200)
        expect(response.body).to.have.property('success', true)

        captureLoginToken(response)
      })
    })

    it('User Authentication with Incorrect Credentials', () => {
      cy.request({
        method: 'POST',
        url: `${authUrl}/login`,
        headers: {
          'Content-Type': 'application/json',
        },
        body: {
          username: uniqueUsername,
          password: 'wrongPassword',
        },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.eq(401)
        expect(response.body).to.have.property('success', false)
        expect(response.body)
          .to.have.property('message')
          .match(/invalid credentials/i)
      })
    })

    it('Token Validation', () => {
      expect(authToken).to.be.a('string').and.not.be.empty

      cy.request({
        method: 'POST',
        url: `${authUrl}/validate/token`,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: {
          token: authToken,
        },
      }).then((response) => {
        expect(response.status).to.eq(200)
        expect(response.body).to.have.property('success', true)
        expect(response.body).to.have.property('data').that.is.an('object')
      })
    })
  })

  context('User Deletion Tests', () => {
    it('Attempt to Delete User by ID without Authentication (expect 403)', () => {
      expect(createdUserId).to.exist

      cy.request({
        method: 'DELETE',
        url: `${baseUrl}/${createdUserId}`,
        headers: {
          Accept: 'application/json',
        },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.eq(403)
        expect(response.body).to.have.property('success', false)
        expect(response.body)
          .to.have.property('message')
          .that.includes('You do not have permission to delete this user')
      })
    })

    it('Delete User by ID with Authentication', () => {
      expect(createdUserId).to.exist
      expect(createdUserToken).to.be.a('string').and.not.be.empty

      const deleteUser = (
        attempt = 1,
      ): Cypress.Chainable<Cypress.Response<any>> => {
        return cy
          .request({
            method: 'DELETE',
            url: `${baseUrl}/${createdUserId}`,
            headers: {
              Accept: 'application/json',
              Authorization: `Bearer ${createdUserToken}`,
            },
            failOnStatusCode: false,
          })
          .then((response) => {
            const message = String(response.body?.message ?? '')

            const isPoolTimeout =
              response.status === 400 &&
              /pool timeout|failed to retrieve a connection/i.test(message)

            if (isPoolTimeout && attempt < 3) {
              cy.wait(1000 * attempt)

              return deleteUser(attempt + 1)
            }

            return cy.wrap(response)
          })
      }

      deleteUser().then((response) => {
        expect(
          response.status,
          `delete status: ${response.status} ${JSON.stringify(response.body)}`,
        ).to.eq(200)

        expect(response.body).to.have.property('success', true)
        expect(response.body)
          .to.have.property('message')
          .that.includes(`User with ID ${createdUserId} successfully deleted`)

        createdUserId = undefined
      })
    })
  })
})
