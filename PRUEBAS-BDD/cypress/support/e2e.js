// Los hooks BDD y todas las definiciones están centralizados en testing.cy.js.
Cypress.Screenshot.defaults({ blackout: ['input[type="password"]', 'input[name*="contrasenia"]', 'input[name*="password"]'] });
Cypress.Keyboard.defaults({ keystrokeDelay: 0 });
