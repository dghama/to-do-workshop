import { Router, type RequestHandler } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { API_DOCS_PATH, API_DOCS_TITLE, OPENAPI_JSON_ROUTE } from '@docs/constants.js';
import { createOpenApiDocument } from '@docs/openapi-document.js';

/** Swagger UI embeds its own style block, so scope a style-src exception to docs only. */
export const docsSecurityMiddleware: RequestHandler = helmet({
  contentSecurityPolicy: {
    directives: {
      baseUri: ["'self'"],
      connectSrc: ["'self'"],
      defaultSrc: ["'self'"],
      fontSrc: ["'self'", 'data:'],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
});

export function createDocsRouter(): Router {
  const router = Router();
  const document: Record<string, unknown> = createOpenApiDocument();

  router.get(OPENAPI_JSON_ROUTE, (_request, response) => {
    response.set('Cache-Control', 'no-store').json(document);
  });

  // Swagger UI emits relative asset URLs. Make them absolute so both
  // /api/v1/docs and /api/v1/docs/ resolve assets under the docs router.
  const swaggerHtml = swaggerUi
    .generateHTML(document, {
      customSiteTitle: API_DOCS_TITLE,
      swaggerOptions: { deepLinking: true },
    })
    .replaceAll('"./', `"${API_DOCS_PATH}/`)
    .replaceAll("'./", `'${API_DOCS_PATH}/`);

  const uiHandler: RequestHandler = (_request, response) => {
    response.set('Cache-Control', 'no-store').type('html').send(swaggerHtml);
  };
  router.get('', uiHandler);
  router.get('/', uiHandler);
  router.use(swaggerUi.serve);

  return router;
}
