describe('Shareable art collections', () => {
  const collection = {
    id: 900001,
    slug: 'gallery-link-fixture',
    label: 'Gallery link fixture',
    description: 'A public fixture collection',
    userId: 1,
    isPublic: true,
    isMature: false,
    isActive: true,
    artImageCount: 1,
    ArtImages: [
      {
        id: 900002,
        userId: 1,
        isPublic: true,
        isMature: false,
        isActive: true,
        fileName: 'fixture.webp',
        imagePath: '/images/backtree.webp',
        fileType: 'webp',
      },
    ],
  }

  beforeEach(() => {
    cy.intercept('GET', '**/api/art/collection?*', {
      success: true,
      data: [collection],
    })
    cy.intercept('GET', '**/api/art/collection/900001', {
      success: true,
      data: collection,
    })
  })

  it('opens a direct link and restores it on refresh and browser back', () => {
    cy.visit('/art?collection=gallery-link-fixture')
    cy.contains('h3', collection.label).should('be.visible')
    cy.contains('h2', 'fixture.webp').should('be.visible')
    cy.reload()
    cy.contains('h3', collection.label).should('be.visible')
    cy.get('main').contains('button', 'Collections').click()
    cy.location('search').should('not.include', 'collection=')
    cy.get('[data-art-model="artCollection"][data-art-model-id="900001"]')
      .contains(collection.label)
      .click()
    cy.location('search').should('include', 'collection=gallery-link-fixture')
    cy.contains('h3', collection.label).should('be.visible')
    cy.go('back')
    cy.contains('h3', collection.label).should('not.exist')
    cy.go('forward')
    cy.contains('h3', collection.label).should('be.visible')
  })

  it('does not open a collection absent from the authorized list', () => {
    cy.visit('/art?collection=not-visible')
    cy.contains('This collection is unavailable with the current filters.').should(
      'be.visible',
    )
    cy.contains('h3', collection.label).should('not.exist')
  })
})
