<?php
function  get_shortest($woof_nb) {
    $Lmin=$woof_nb[0];
    for ($i= 0 ; $i <= (count($woof_nb)-1) ; $i++){
        if (strlen($Lmin)> strlen($woof_nb[$i])){
            $Lmin = $woof_nb[$i];
        }
    }
return $Lmin;
}

?>
