using Razao.Api.Extensions;

namespace Razao.Api.IntegrationTests;

/// <summary>
/// O build do Angular põe um código no nome dos .js e .css (main-7HRF2QXA.js). Uma versão nova gera nomes novos,
/// então esses arquivos podem ficar guardados no navegador para sempre. O index.html não muda de nome: é ele que
/// aponta para os arquivos novos, por isso precisa ser conferido sempre.
/// </summary>
public class SpaHostingTests
{
    private const string Forever = "public, max-age=31536000, immutable";

    [Theory]
    [InlineData("main-7HRF2QXA.js")]
    [InlineData("chunk-ABCD1234.js")]
    [InlineData("styles-QWERTY12.css")]
    public void BuildFiles_AreCachedForAYear(string fileName) =>
        Assert.Equal(Forever, SpaHosting.CacheControlFor(fileName));

    [Theory]
    [InlineData("index.html")]
    [InlineData("favicon.ico")]
    public void OtherFiles_AreCheckedEveryTime(string fileName) =>
        Assert.Equal("no-cache", SpaHosting.CacheControlFor(fileName));

    [Fact]
    public void Extension_IgnoresCase() =>
        Assert.Equal(Forever, SpaHosting.CacheControlFor("MAIN-7HRF2QXA.JS"));
}
