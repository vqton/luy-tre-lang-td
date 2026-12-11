extends Node2D

func _process(_delta: float) -> void:
	$RiceLabel.text = "Lua: " + str($GameBoard.get_rice())
