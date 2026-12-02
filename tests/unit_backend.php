<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/Models/TerritoryModel.php';
require_once __DIR__ . '/../core/PdfReport.php';

final class TerritoryTestConnection extends PDO
{
    public array $queries = [];

    public function __construct(private array $sectors, private array $neighborhoods)
    {
    }

    public function prepare(string $query, array $options = []): PDOStatement
    {
        return new TerritoryTestStatement(function (array $params) use ($query) {
            $this->queries[] = $params;
            if (str_contains($query, 'FROM comunas')) {
                return $this->sectors[$params[0]] ?? false;
            }
            if (str_contains($query, 'FROM barrios')) {
                return $this->neighborhoods[$params[1]][$params[0]] ?? false;
            }
            throw new LogicException('Consulta territorial inesperada.');
        });
    }
}

final class TerritoryTestStatement extends PDOStatement
{
    private mixed $result = false;

    public function __construct(private Closure $lookup)
    {
    }

    public function execute(?array $params = null): bool
    {
        $this->result = ($this->lookup)($params ?? []);
        return true;
    }

    public function fetch(int $mode = PDO::FETCH_DEFAULT, int $cursorOrientation = PDO::FETCH_ORI_NEXT, int $cursorOffset = 0): mixed
    {
        return $this->result;
    }

    public function fetchColumn(int $column = 0): mixed
    {
        return $this->result;
    }
}

function expectSame(mixed $expected, mixed $actual): void
{
    if ($expected !== $actual) {
        throw new RuntimeException('Esperado ' . var_export($expected, true) . ', recibido ' . var_export($actual, true));
    }
}

function expectContains(string $fragment, string $value): void
{
    expectSame(true, str_contains($value, $fragment));
}

$territoryCases = [
    'T01 | Rechaza una comuna omitida sin consultar el catálogo' => [
        [], ['errors' => ['Selecciona una comuna o corregimiento válido.']], [],
    ],
    'T02 | Rechaza identificadores de comuna no positivos' => [
        ['id_comuna' => 0], ['errors' => ['Selecciona una comuna o corregimiento válido.']], [],
    ],
    'T03 | Rechaza un sector que no está en el catálogo' => [
        ['id_comuna' => 999], ['errors' => ['El sector no está disponible en el catálogo territorial.']], [[999]],
    ],
    'T04 | Exige el nombre de la vereda para un corregimiento' => [
        ['id_comuna' => 2, 'barrio' => '   '], ['errors' => ['Especifica la vereda o sector rural.']], [[2]],
    ],
    'T05 | Normaliza la vereda y obtiene el corregimiento del catálogo' => [
        ['id_comuna' => '2', 'id_barrio' => 10, 'barrio' => '  La Vorágine  ', 'corregimiento' => 'Otro'],
        ['id_comuna' => 2, 'id_barrio' => null, 'barrio' => 'La Vorágine', 'corregimiento' => 'Pance'], [[2]],
    ],
    'T06 | Rechaza combinar una comuna urbana con un corregimiento' => [
        ['id_comuna' => 1, 'id_barrio' => 10, 'corregimiento' => 'Pance'],
        ['errors' => ['No combines una comuna urbana con un corregimiento.']], [[1]],
    ],
    'T07 | Exige seleccionar un barrio del catálogo urbano' => [
        ['id_comuna' => 1], ['errors' => ['Selecciona un barrio del catálogo oficial.']], [[1]],
    ],
    'T08 | Rechaza un barrio de otra comuna' => [
        ['id_comuna' => 1, 'id_barrio' => 30],
        ['errors' => ['El barrio seleccionado no pertenece a la comuna indicada.']], [[1], [30, 1]],
    ],
    'T09 | Usa el nombre oficial del barrio y normaliza los identificadores' => [
        ['id_comuna' => '1', 'id_barrio' => '10', 'barrio' => 'Nombre libre'],
        ['id_comuna' => 1, 'id_barrio' => 10, 'barrio' => 'Terrón Colorado', 'corregimiento' => null], [[1], [10, 1]],
    ],
];

$cases = [];
$connectionProperty = new ReflectionProperty(Database::class, 'instance');
foreach ($territoryCases as $name => [$input, $expected, $queries]) {
    $cases[$name] = static function () use ($connectionProperty, $input, $expected, $queries): void {
        $pdo = new TerritoryTestConnection(
            [1 => ['tipo' => 'Urbana'], 2 => ['tipo' => 'Corregimiento', 'nombre_comuna' => 'Pance']],
            [1 => [10 => 'Terrón Colorado'], 3 => [30 => 'Otro barrio']],
        );
        // El singleton recibe un doble local. No se crea una conexión real.
        $previous = $connectionProperty->getValue();
        $connectionProperty->setValue(null, $pdo);
        try {
            expectSame($expected, (new TerritoryModel())->validate($input));
            expectSame($queries, $pdo->queries);
        } finally {
            $connectionProperty->setValue(null, $previous);
        }
    };
}

$cases += [
    'P01 | Emite un PDF de una página con el mensaje para un informe vacío' => static function (): void {
        $pdf = PdfReport::build('Informe', []);
        expectSame(true, str_starts_with($pdf, "%PDF-1.4\n"));
        expectContains('/Count 1 /Kids [4 0 R]', $pdf);
        expectContains('(Sin registros.) Tj', $pdf);
        expectSame(true, str_ends_with($pdf, "%%EOF\n"));
    },
    'P02 | Conserva acentos y escapa paréntesis y barras invertidas' => static function (): void {
        $pdf = PdfReport::build('Ubicación', ['Bogotá (sede) C:\\Cali']);
        expectContains("(Ubicaci\xF3n) Tj", $pdf);
        expectContains("(Bogot\xE1 \\(sede\\) C:\\\\Cali) Tj", $pdf);
    },
    'P03 | Ajusta una línea larga sin perder texto' => static function (): void {
        $pdf = PdfReport::build('Informe', [str_repeat('A', 92) . 'B']);
        expectContains('(' . str_repeat('A', 92) . ') Tj 0 -16 Td (B) Tj', $pdf);
    },
    'P04 | Respeta el cambio de página entre las líneas 44 y 45' => static function (): void {
        $lines = array_map(static fn(int $i): string => "Fila $i", range(1, 45));
        $pdf = PdfReport::build('Informe', $lines);
        expectContains('/Count 2 /Kids [4 0 R 6 0 R]', $pdf);
        expectSame(2, preg_match_all('/\nstream\n(.*?)\nendstream/s', $pdf, $streams));
        expectContains('(Fila 44) Tj', $streams[1][0]);
        expectSame(false, str_contains($streams[1][0], '(Fila 45) Tj'));
        expectContains('(Fila 45) Tj', $streams[1][1]);
    },
    'P05 | Mantiene juntas las líneas de una visita si no caben en la página' => static function (): void {
        $lines = [...array_fill(0, 42, 'Otra visita'), '', 'Visita Cali', 'Dirección Cali'];
        $streams = explode("\nendstream", PdfReport::build('Informe', $lines));
        expectSame(false, str_contains($streams[0], '(Visita Cali) Tj'));
        expectContains('(Visita Cali) Tj', $streams[1]);
        expectContains('(Direcci' . "\xF3" . 'n Cali) Tj', $streams[1]);
    },
    'P06 | Registra los offsets correctos en la tabla de referencias del PDF' => static function (): void {
        $pdf = PdfReport::build('Informe', ['Contenido']);
        expectSame(1, preg_match('/startxref\n(\d+)\n%%EOF/', $pdf, $matches));
        $section = explode("\n", substr($pdf, (int) $matches[1]));
        expectSame('xref', $section[0]);
        expectSame('0 6', $section[1]);
        for ($id = 1; $id <= 5; $id++) {
            $object = "$id 0 obj\n";
            expectSame($object, substr($pdf, (int) $section[$id + 2], strlen($object)));
        }
    },
];

$failed = 0;
foreach ($cases as $name => $case) {
    try {
        $case();
        echo "PASS $name\n";
    } catch (Throwable $error) {
        $failed++;
        echo "FAIL $name\n";
        fwrite(STDERR, $error->getMessage() . PHP_EOL);
    }
}
printf("%d casos, %d fallos\n", count($cases), $failed);
exit($failed === 0 ? 0 : 1);
