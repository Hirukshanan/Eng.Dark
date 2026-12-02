import from byllm.lib { Model }
import from importlib { import_module }

test {
    model = Model(model_name="mockllm", config={"outputs": [[1, 0]]});
    adapter = import_module("darkx_model");
    result = adapter._rank(model, "overview", ["Public fact one.", "Public fact two."], 100, 3);
    assert result == [1, 0];
}
