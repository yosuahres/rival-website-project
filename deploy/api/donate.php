<?php
/**
 * POST /api/donate.php — starts a Midtrans Snap payment for a donation.
 *
 * The browser sends what the donor picked and who they are; this script works
 * out the price itself (packages come from donation-packages.json, never from
 * the request), asks Midtrans for a Snap token with the server key, and hands
 * back the token plus what the page needs to open the Snap popup.
 *
 * Every completed payment is recorded in the Midtrans dashboard, donor details
 * included, so the site keeps no database of its own.
 *
 * Kept compatible with PHP 7.4 and free of Composer dependencies so it runs on
 * stock shared hosting (Hostinger). Keys are read by midtrans_config() below — never put
 * them in this file.
 */

declare(strict_types=1);

// Warnings go to the error log, never into the JSON (or the browser).
ini_set('display_errors', '0');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const MAX_BODY_BYTES = 8192;
const SNAP_SANDBOX = 'https://app.sandbox.midtrans.com';
const SNAP_PRODUCTION = 'https://app.midtrans.com';

/** Sends a JSON response and stops. */
function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(int $status, string $message): void
{
    respond($status, ['error' => $message]);
}

/**
 * Reads the Midtrans keys. Environment variables win (handy locally, see
 * scripts/dev-php.mjs); otherwise a PHP file outside the web root, by default
 * rival-secrets/midtrans.php in the folder that contains public_html, returning:
 *
 *   <?php return [
 *       'server_key'    => 'Mid-server-…',
 *       'client_key'    => 'Mid-client-…',
 *       'is_production' => false,
 *   ];
 *
 * Set RIVAL_MIDTRANS_CONFIG to use a different path.
 */
function midtrans_config(): array
{
    $serverKey = getenv('MIDTRANS_SERVER_KEY');
    $clientKey = getenv('MIDTRANS_CLIENT_KEY');
    if ($serverKey && $clientKey) {
        return [
            'server_key' => $serverKey,
            'client_key' => $clientKey,
            'is_production' => getenv('MIDTRANS_IS_PRODUCTION') === 'true',
        ];
    }

    $path = getenv('RIVAL_MIDTRANS_CONFIG')
        ?: dirname((string) ($_SERVER['DOCUMENT_ROOT'] ?? '')) . '/rival-secrets/midtrans.php';
    if (!is_readable($path)) {
        error_log("donate.php: Midtrans config not found at $path");
        fail(503, 'Online payment is not set up yet. Please try again later.');
    }

    $config = require $path;
    if (!is_array($config) || empty($config['server_key']) || empty($config['client_key'])) {
        error_log("donate.php: Midtrans config at $path is missing server_key or client_key");
        fail(503, 'Online payment is not set up yet. Please try again later.');
    }

    return [
        'server_key' => (string) $config['server_key'],
        'client_key' => (string) $config['client_key'],
        'is_production' => ($config['is_production'] ?? false) === true,
    ];
}

/** The package list shared with the page: a copy beside this file once deployed, the source in the repo. */
function donation_catalog(): array
{
    foreach ([__DIR__ . '/donation-packages.json', __DIR__ . '/../../src/data/donation-packages.json'] as $path) {
        if (is_readable($path)) {
            $catalog = json_decode((string) file_get_contents($path), true);
            if (is_array($catalog)) {
                return $catalog;
            }
        }
    }
    error_log('donate.php: donation-packages.json not found');
    fail(500, 'Something went wrong. Please try again later.');
}

function clean_text($value, int $maxLength): string
{
    if (!is_string($value)) {
        return '';
    }
    $value = trim(preg_replace('/\s+/u', ' ', $value) ?? '');
    return mb_substr($value, 0, $maxLength);
}

/** Normalises an Indonesian mobile number to +62…, or returns '' if it is not one. */
function clean_phone($value): string
{
    if (!is_string($value)) {
        return '';
    }
    $digits = preg_replace('/[\s().-]/', '', $value) ?? '';
    if (!preg_match('/^(?:\+62|62|0)(8\d{7,12})$/', $digits, $match)) {
        return '';
    }
    return '+62' . $match[1];
}

/** Turns the request into a validated donation, or answers 422. */
function read_donation(array $input, array $catalog): array
{
    $name = clean_text($input['name'] ?? null, 100);
    $email = clean_text($input['email'] ?? null, 254);
    $phone = clean_phone($input['phone'] ?? null);
    $address = clean_text($input['address'] ?? null, 255);
    $choice = $input['package'] ?? null;

    if ($name === '') {
        fail(422, 'Please enter your name.');
    }
    if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        fail(422, 'Please enter a valid email address.');
    }
    if ($phone === '') {
        fail(422, 'Please enter a valid Indonesian mobile number, e.g. 081234567890.');
    }

    if ($choice === 'custom') {
        $amount = $input['amount'] ?? null;
        $min = (int) $catalog['customMinimum'];
        $max = (int) $catalog['customMaximum'];
        if (!is_int($amount) || $amount < $min || $amount > $max) {
            fail(422, sprintf('Please enter an amount between Rp%s and Rp%s.', number_format($min, 0, ',', '.'), number_format($max, 0, ',', '.')));
        }
        return [
            'name' => $name, 'email' => $email, 'phone' => $phone, 'address' => $address,
            'item' => ['id' => 'custom', 'name' => 'RIVAL ITS donation', 'price' => $amount],
        ];
    }

    foreach ($catalog['packages'] as $package) {
        if ($package['id'] === $choice) {
            if ($address === '') {
                fail(422, 'Please enter your address so we can send your package.');
            }
            return [
                'name' => $name, 'email' => $email, 'phone' => $phone, 'address' => $address,
                'item' => [
                    'id' => $package['id'],
                    'name' => 'RIVAL ITS donation - ' . $package['name'],
                    'price' => (int) $package['price'],
                ],
            ];
        }
    }

    fail(422, 'Please choose a package or enter an amount.');
}

/** Asks Midtrans for a Snap token. */
function create_snap_transaction(array $donation, array $config): array
{
    if (!function_exists('curl_init')) {
        error_log('donate.php: the PHP curl extension is not enabled');
        fail(500, 'Something went wrong. Please try again later.');
    }

    // Unique per attempt; Midtrans allows letters, digits, -, _, ~ and . up to 50 chars.
    $orderId = 'RIVAL-' . gmdate('Ymd') . '-' . bin2hex(random_bytes(5));
    $item = $donation['item'];

    $payload = [
        'transaction_details' => ['order_id' => $orderId, 'gross_amount' => $item['price']],
        'item_details' => [[
            'id' => $item['id'],
            'name' => mb_substr($item['name'], 0, 50),
            'price' => $item['price'],
            'quantity' => 1,
        ]],
        'customer_details' => [
            'first_name' => $donation['name'],
            'email' => $donation['email'],
            'phone' => $donation['phone'],
        ],
        // Shown on the transaction in the Midtrans dashboard: what was chosen and where to send it.
        'custom_field1' => $item['id'],
        'custom_field2' => $donation['address'],
    ];
    if ($donation['address'] !== '') {
        $payload['customer_details']['shipping_address'] = [
            'first_name' => $donation['name'],
            'phone' => $donation['phone'],
            'address' => $donation['address'],
        ];
    }

    $base = $config['is_production'] ? SNAP_PRODUCTION : SNAP_SANDBOX;
    $curl = curl_init($base . '/snap/v1/transactions');
    curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            'Accept: application/json',
            'Content-Type: application/json',
            'Authorization: Basic ' . base64_encode($config['server_key'] . ':'),
        ],
        CURLOPT_POSTFIELDS => json_encode($payload),
    ]);
    $raw = curl_exec($curl);
    $status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $curlError = curl_error($curl);
    if (PHP_VERSION_ID < 80000) {
        curl_close($curl); // a no-op since PHP 8, deprecated in 8.5
    }

    $response = is_string($raw) ? json_decode($raw, true) : null;
    if ($status !== 201 || !is_array($response) || empty($response['token'])) {
        error_log(sprintf(
            'donate.php: Snap request failed (HTTP %d) %s %s',
            $status,
            $curlError,
            is_string($raw) ? mb_substr($raw, 0, 500) : ''
        ));
        fail(502, 'The payment service is not responding. Please try again in a moment.');
    }

    return [
        'order_id' => $orderId,
        'token' => $response['token'],
        'redirect_url' => $response['redirect_url'] ?? null,
        'client_key' => $config['client_key'],
        'snap_js_url' => $base . '/snap/snap.js',
    ];
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    fail(405, 'Use POST.');
}

$body = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
if ($body === false || strlen($body) > MAX_BODY_BYTES) {
    fail(413, 'Request too large.');
}
$input = json_decode($body, true);
if (!is_array($input)) {
    fail(400, 'Invalid request.');
}

$config = midtrans_config();
$donation = read_donation($input, donation_catalog());
respond(200, create_snap_transaction($donation, $config));
