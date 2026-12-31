<?php 

function  render_body (string $Fichier ){
    if ($Fichier ==='home'){
        return file_get_contents("home.html");


    } elseif ($Fichier ==='sql'){
        return file_get_contents("sql.html");

    } elseif ($Fichier ==='php'){
        return file_get_contents("php.html");

    } else{
    return '<p>Unknown page</p>';
    }

}

?>