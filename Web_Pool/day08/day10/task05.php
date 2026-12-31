<?php
function calc_average(array $numbers)
{
    $Moyenne_numbers = 0;

    for ($i = 0; $i < count($numbers); $i++) {
        $Moyenne_numbers += $numbers[$i];
    }

    return round($Moyenne_numbers / count($numbers), 1);
}
?>
