describe('Login de cliente', () => {
  beforeEach(() => {
    cy.visit('/listpedidos/add');
  });

  it('deberia mostrar el formulario de login', () => {
    cy.get('input[type="email"]').should('exist');
    cy.get('input[type="password"]').should('exist');
    cy.get('button').contains('Iniciar Sesión').should('exist');
  });

  it('deberia mostrar error con credenciales invalidas', () => {
    cy.get('input[type="email"]').type('emailinvalido@ejemplo.com');
    cy.get('input[type="password"]').type('passwordincorrecto');
    cy.get('button').contains('Iniciar Sesión').click();
    cy.get('.toast-error').should('exist');
  });

  it('deberia autenticar correctamente con credenciales validas', () => {
    const email = Cypress.env('TEST_CLIENT_EMAIL');
    const password = Cypress.env('TEST_CLIENT_PASSWORD');

    expect(
      email,
      'Definir TEST_CLIENT_EMAIL mediante --env o CYPRESS_TEST_CLIENT_EMAIL'
    ).to.be.a('string').and.not.be.empty;
    expect(
      password,
      'Definir TEST_CLIENT_PASSWORD mediante --env o CYPRESS_TEST_CLIENT_PASSWORD'
    ).to.be.a('string').and.not.be.empty;

    cy.get('input[type="email"]').type(email);
    cy.get('input[type="password"]').type(password);
    cy.get('button').contains('Iniciar Sesión').click();
    cy.get('.toast-success').should('exist');
  });
});
