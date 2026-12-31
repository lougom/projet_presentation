<?php
function  dog_bark(int $woof_nb) {
    if ($woof_nb>0){
        for ($i = 1; $i <= $woof_nb; $i++) {
            print  "woof";
            if ($i <($woof_nb)){
                    print  " ";
            }
        }
    
    }
      print  "\n";
}
?>
