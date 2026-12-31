<?php 

function  dynamic_body(){
    if ($_GET["page"]  ==='home'){
        return file_get_contents("home.html");


    } elseif ($_GET["page"]  ==='sql'){
        return file_get_contents("sql.html");

    } elseif ($_GET["page"]  ==='php'){
        return file_get_contents("php.html");

    } else{
    return '<p>Unknown page</p>';
    }

}

?>