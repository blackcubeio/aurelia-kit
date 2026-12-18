<?php

declare(strict_types=1);

/**
 * @copyright 2010-2026 Blackcube - Philippe Gaultier
 * @license https://www.blackcube.io/license
 * @link https://www.blackcube.io
 */

/**
 * THE PHP SERVER OF THE TESTS OF @blackcube/aurelia-kit — what the kit asks a server, in plain PHP, under the built-in
 * server (`php -S`): the HTML of a dialog and the answers to its forms (`IDialogResponse`), the fragments of ajaxify.
 * The markup it sends follows the contract of the kit, not the one of a widget library. Started by
 * `test/global-setup.ts`.
 */

/**
 * A header of the request, whatever its case; null when absent.
 */
function requestHeader(string $name): ?string
{
    $found = null;
    foreach (getallheaders() as $headerName => $headerValue) {
        if (strtolower($headerName) === strtolower($name)) {
            $found = $headerValue;
        }
    }
    return $found;
}

/**
 * The origin of this server, for the actions of the forms it sends: the page of the tests is served elsewhere.
 */
function serverOrigin(): string
{
    return 'http://' . $_SERVER['HTTP_HOST'];
}

/**
 * The whole HTML of a dialog, as the server renders it: a frame, a field, a password field driven by bleet-password,
 * a close button, a form posted to the echo route with a named submit button.
 */
function dialogContent(string $title): string
{
    return '<div data-test="frame">'
        . '<h2 data-test="title">' . htmlspecialchars($title) . '</h2>'
        . '<button type="button" data-dialog="close" data-test="close"><span data-test="close-icon">x</span></button>'
        . '<form method="post" action="' . serverOrigin() . '/dialogs/echoes" data-test="form">'
        . '<input type="text" name="title" value="Draft">'
        . '<div bleet-password>'
        . '<input type="password" name="secret" value="s3cret" data-test="secret">'
        . '<button type="button" data-password="toggle" data-test="toggle">'
        . '<span data-password="icon-hidden" data-password-show data-password-hide="hidden">hidden</span>'
        . '<span data-password="icon-visible" data-password-show data-password-hide="hidden" class="hidden">visible</span>'
        . '</button>'
        . '</div>'
        . '<button type="submit" name="save" value="draft" data-test="submit">Save</button>'
        . '</form>'
        . '</div>';
}

/**
 * What the echo route received, as HTML: the method, the fields read by PHP ($_POST, POST only), the content type and
 * the headers of the kit.
 */
function echoContent(): string
{
    $received = [
        'method' => $_SERVER['REQUEST_METHOD'],
        'fields' => (object) $_POST,
        'contentType' => explode(';', requestHeader('Content-Type') ?? '')[0],
        'requestedWith' => requestHeader('X-Requested-With'),
        'requestedFor' => requestHeader('X-Requested-For'),
    ];
    return '<pre data-test="echo">' . htmlspecialchars(json_encode($received, JSON_UNESCAPED_SLASHES)) . '</pre>';
}

/**
 * The body of a JSON request, null when there is none.
 */
function jsonBody(): ?array
{
    $decoded = json_decode((string) file_get_contents('php://input'), true);
    $body = null;
    if (is_array($decoded) === true) {
        $body = $decoded;
    }
    return $body;
}

/**
 * What an ajaxify route received: the method, the query, the fields read by PHP ($_POST, POST only), the JSON body, the
 * content type and the headers of the kit.
 */
function ajaxifyReceived(): array
{
    return [
        'method' => $_SERVER['REQUEST_METHOD'],
        'query' => (object) $_GET,
        'fields' => (object) $_POST,
        'json' => jsonBody(),
        'contentType' => explode(';', requestHeader('Content-Type') ?? '')[0],
        'requestedWith' => requestHeader('X-Requested-With'),
        'requestedFor' => requestHeader('X-Requested-For'),
    ];
}

/**
 * The fragment of a zone, as the server renders it for ajaxify: what it received, and a bleet-toaster-trigger, so that
 * the attributes of the fragment can be seen at work.
 */
function fragmentContent(): string
{
    return '<div data-test="fragment">'
        . '<button type="button" bleet-toaster-trigger="level: info; content: From the fragment" data-test="fragment-toast">Toast</button>'
        . '<pre data-test="echo">' . htmlspecialchars(json_encode(ajaxifyReceived(), JSON_UNESCAPED_SLASHES)) . '</pre>'
        . '</div>';
}

/**
 * An answer: its status, its body (JSON or text), its headers.
 */
function answer(int $status, array|string $body, array $headers = []): array
{
    return [
        'status' => $status,
        'body' => $body,
        'headers' => $headers,
    ];
}

/**
 * The routes of the dialogs: the HTML of a dialog (its title from `title`, held back `delay` ms so that the loader can
 * be seen), the answers to its forms, a failure (held back `delay` ms as well).
 */
function serveDialogs(string $route): array
{
    switch ($route) {
        case 'GET /dialogs/edit':
            usleep((int) ($_GET['delay'] ?? '0') * 1000);
            $served = answer(200, [
                'content' => dialogContent($_GET['title'] ?? 'Edit'),
            ]);
            break;
        case 'POST /dialogs/echoes':
        case 'PATCH /dialogs/echoes':
            $served = answer(200, [
                'content' => echoContent(),
            ]);
            break;
        case 'POST /dialogs/closes':
            $served = answer(200, [
                'action' => 'close',
                'toast' => [
                    'level' => 'success',
                    'title' => 'Saved',
                    'content' => 'The item has been saved.',
                ],
            ]);
            break;
        case 'POST /dialogs/toasts':
            $served = answer(200, [
                'toast' => [
                    'level' => 'info',
                    'content' => 'Nothing changed.',
                ],
            ]);
            break;
        case 'POST /dialogs/ajaxifies':
            $served = answer(200, [
                'ajaxify' => [
                    'id' => 'list',
                    'url' => null,
                    'action' => 'refresh',
                ],
            ]);
            break;
        case 'GET /dialogs/failures':
        case 'POST /dialogs/failures':
            usleep((int) ($_GET['delay'] ?? '0') * 1000);
            $served = answer(500, [
                'message' => 'Internal Server Error',
                'statusCode' => 500,
            ]);
            break;
        default:
            $served = answer(404, [
                'message' => 'Not Found',
                'statusCode' => 404,
            ]);
            break;
    }
    return $served;
}

/**
 * The routes of ajaxify: the fragment of a zone (any method), the answer to a bleet-ajaxify-trigger — the element
 * the trigger takes back (its state `on`, what the server received, its first child an unchecked checkbox), a toast, a
 * refresh of the zone `zone` —, a failure.
 */
function serveAjaxify(string $route): array
{
    switch ($route) {
        case 'GET /ajaxify/fragments':
        case 'POST /ajaxify/fragments':
        case 'PUT /ajaxify/fragments':
        case 'PATCH /ajaxify/fragments':
            $served = answer(200, fragmentContent());
            break;
        case 'GET /ajaxify/triggers':
        case 'POST /ajaxify/triggers':
            $served = answer(200, [
                'element' => '<div data-state="on" data-received="' . htmlspecialchars(json_encode(ajaxifyReceived(), JSON_UNESCAPED_SLASHES)) . '">'
                    . '<input type="checkbox" name="active" value="yes">'
                    . '</div>',
                'toast' => [
                    'level' => 'success',
                    'content' => 'Updated.',
                ],
                'ajaxify' => [
                    'id' => 'zone',
                    'url' => null,
                    'action' => 'refresh',
                ],
            ]);
            break;
        case 'GET /ajaxify/failures':
        case 'POST /ajaxify/failures':
            $served = answer(500, [
                'message' => 'Internal Server Error',
                'statusCode' => 500,
            ]);
            break;
        default:
            $served = answer(404, [
                'message' => 'Not Found',
                'statusCode' => 404,
            ]);
            break;
    }
    return $served;
}

/**
 * The request served: a preflight answered by the CORS, a route of the kit.
 */
function serve(): array
{
    $method = $_SERVER['REQUEST_METHOD'];
    $path = (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    if ($method === 'OPTIONS') {
        $served = answer(204, '', [
            'Access-Control-Allow-Methods: ' . (requestHeader('Access-Control-Request-Method') ?? 'GET'),
            'Access-Control-Allow-Headers: ' . (requestHeader('Access-Control-Request-Headers') ?? ''),
        ]);
    } elseif (str_starts_with($path, '/ajaxify/') === true) {
        $served = serveAjaxify($method . ' ' . $path);
    } else {
        $served = serveDialogs($method . ' ' . $path);
    }
    return $served;
}

$served = serve();

$origin = requestHeader('Origin');
if ($origin !== null) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
}
http_response_code($served['status']);
if (is_array($served['body']) === true) {
    header('Content-Type: application/json');
} else {
    header('Content-Type: text/html; charset=utf-8');
}
foreach ($served['headers'] as $headerLine) {
    header($headerLine);
}
if ($served['status'] !== 204) {
    if (is_array($served['body']) === true) {
        echo json_encode($served['body'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    } else {
        echo $served['body'];
    }
}

return true;
